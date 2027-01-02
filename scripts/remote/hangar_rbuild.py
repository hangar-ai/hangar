#!/usr/bin/env python3
"""Hangar's Rust builds on a machine rented from Vast.ai: nothing is compiled on this PC.

  scripts/remote/rcargo <cargo arguments…>   cargo on the build machine, in a copy of the current git worktree
  scripts/remote/rbuild check [--keep-going] tooling tests and the CI rust job's Linux checks in one remote call
  scripts/remote/rbuild check --affected [--base REF]
                                             the same checks for the crates the branch changes and those that depend on
                                             them (files differing from REF's merge-base; by default local main for a branch
                                             built on it, the last commit that passed in the workspace's own checkout, else
                                             origin/main); the full check when that cannot be told
  scripts/remote/rbuild up | status | stop | ssh [command] | offers | reap [--watch | --github] | seed [pull]

The machine is one Vast.ai instance (the CPU cores of a GPU host), rented on the first call, labelled
"hangar-rbuild <last use> <boot|busy|idle>", and destroyed 60 min after its last use, by this PC's reaper or by
.github/workflows/rbuild-reaper.yml when the PC is off. A new one starts from the mirror of the last one's
dependencies in ~/.cache/hangar-rbuild/seed (built crates and the cargo registry). Before each run the box keeps
20 GB or 15 % of its disk free, pruning idle lanes if it must. Exit codes: cargo's own; 75 when no build machine
can be had (budget guard, no offer, Vast refusing, connection lost, its disk short even after pruning, or filled up
during the run); 2 for a usage error. It never falls back to compiling here. How it works, costs, troubleshooting:
docs/native/remote-build.md.
"""
import base64
import contextlib
import datetime
import fcntl
import glob
import hashlib
import io
import json
import os
import posixpath
import re
import select
import shlex
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
VM_DIR = os.path.join(HERE, "vm")


def own_settings(environ, home=None):
    """This computer's own settings, for the calls that name no machine: the `HANGAR_RBUILD_…=value` lines of
    ~/.local/state/hangar-rbuild/env. A computer that builds in a container of its own says it there once, and a call
    that forgets it rents nothing. A call that names its machine, its state or its label takes none of them."""
    if any(environ.get("HANGAR_RBUILD_" + name) for name in ("VASTAI", "STATE", "LABEL")):
        return {}
    home = home or os.path.expanduser("~")
    try:
        with open(os.path.join(home, ".local", "state", "hangar-rbuild", "env"), encoding="utf-8") as f:
            lines = [line.strip().partition("=") for line in f]
    except OSError:
        return {}
    return {name: value.replace("$HOME", home) for name, equals, value in lines
            if equals and name.startswith("HANGAR_RBUILD_") and not environ.get(name)}


if __name__ == "__main__":
    os.environ.update(own_settings(os.environ))


def _pool_size():
    """How many build machines work side by side (HANGAR_RBUILD_POOL, else ~/.config/hangar-rbuild/pool, else 1):
    each worktree always goes to the same one (its lanes' caches stay there), chosen from its path."""
    value = os.environ.get("HANGAR_RBUILD_POOL")
    if not value:
        try:
            with open(os.path.expanduser("~/.config/hangar-rbuild/pool"), encoding="utf-8") as f:
                value = f.read().strip()
        except OSError:
            value = "1"
    try:
        return max(1, min(8, int(value)))
    except ValueError:
        return 1


def _built_on():
    """The machine of the run that wrote HANGAR_RBUILD_WHERE. None when no run did."""
    try:
        with open(os.environ.get("HANGAR_RBUILD_WHERE") or os.devnull, encoding="utf-8") as f:
            k = json.load(f).get("machine")
    except (OSError, ValueError, AttributeError):
        return None
    return k if isinstance(k, int) else None


def _pool_index():
    if POOL == 1 or os.environ.get("HANGAR_RBUILD_STATE") or os.environ.get("HANGAR_RBUILD_LABEL"):
        return 0
    moved = os.environ.get("HANGAR_RBUILD_POOL_INDEX", "")  # set by move_to_room and go_elsewhere
    if moved.isdigit():
        return int(moved) % POOL
    built_on = _built_on() if sys.argv[1:2] == ["ssh"] else None  # `rbuild ssh` that fetches what a run made
    if built_on is not None:
        return built_on % POOL
    try:
        top = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True,
                             timeout=10).stdout.strip()
    except (OSError, subprocess.SubprocessError):
        top = ""
    return int(hashlib.sha1((top or os.getcwd()).encode()).hexdigest(), 16) % POOL


POOL = _pool_size()
POOL_INDEX = _pool_index()
# Machine 0 keeps the names of a pool of one, so the machine already up stays the first of the pool.
STATE = os.environ.get("HANGAR_RBUILD_STATE") or os.path.join(
    os.environ.get("XDG_STATE_HOME") or os.path.expanduser("~/.local/state"),
    "hangar-rbuild" + (f"-{POOL_INDEX}" if POOL_INDEX else ""))
CACHE = os.path.join(os.environ.get("XDG_CACHE_HOME") or os.path.expanduser("~/.cache"), "hangar-rbuild")
SEED = os.path.join(CACHE, "seed")
EVENTS = os.path.join(STATE, "events.jsonl")
KEY = os.path.join(STATE, "ssh", "id_ed25519")
VASTAI = os.environ.get("HANGAR_RBUILD_VASTAI") or shutil.which("vastai") or os.path.expanduser("~/.local/bin/vastai")


def env_float(name, default):
    try:
        return float(os.environ.get(name) or default)
    except ValueError:
        return float(default)


GUARD = env_float("HANGAR_RBUILD_GUARD", 5)               # $ a day, this tool's spend
IDLE_MIN = env_float("HANGAR_RBUILD_IDLE_MIN", 60)        # destroyed after this long without a run
BUSY_MAX_MIN = env_float("HANGAR_RBUILD_BUSY_MAX_MIN", 240)  # a "busy" label older than this is a lost run
DISK_GB = int(env_float("HANGAR_RBUILD_DISK", 250))  # 3 lanes of 20 to 45 GB each, the seed, the tools, and room to grow
# Before a run the box keeps this much free, pruning idle lanes to get it (vm/remote.py ensure_space): the larger of
# MIN_FREE_GB and MIN_FREE_PCT % of its disk. A lane started from the seed grows by 15 to 20 GB in its first check.
MIN_FREE_GB = env_float("HANGAR_RBUILD_MIN_FREE", 20)
MIN_FREE_PCT = env_float("HANGAR_RBUILD_MIN_FREE_PCT", 15)
# CARGO_INCREMENTAL on the box: left unset (cargo's default for these dev builds: on) unless "0" or "1" is given. On
# 19 November 2026, a check after a one-line change in hangar-app took 109 s with rustc's incremental caches and 150 s
# without (the CI's setting); they take 5 GB of a 21 GB lane, which the disk guard frees first from idle lanes.
INCREMENTAL = os.environ.get("HANGAR_RBUILD_INCREMENTAL", "")
THREADS = os.environ.get("HANGAR_RBUILD_THREADS", "")  # "0": one thread a crate, as the CI (vm/rustc-threads.sh)
AS_BUILT = os.environ.get("HANGAR_RBUILD_AS_BUILT", "")  # "0": no test program before all are built (CHECK_STEPS)
MAX_DPH = env_float("HANGAR_RBUILD_MAX_DPH", 0.36)
MAX_STORAGE = env_float("HANGAR_RBUILD_MAX_STORAGE", 0.40)  # $ per GB-month
MIN_THREADS = int(env_float("HANGAR_RBUILD_MIN_THREADS", 32))
MIN_RAM_GB = int(env_float("HANGAR_RBUILD_MIN_RAM", 63))
LANES = int(env_float("HANGAR_RBUILD_LANES", 3))
# In a pool, a run that finds every lane of its machine busy waits this long for one, then goes to another machine that is
# up: colder there, but at once. On 23 December 2026 a worktree waited 40 minutes beside two idle machines.
ELSEWHERE_S = env_float("HANGAR_RBUILD_ELSEWHERE_S", 30)
# A machine a call found up this long ago is only asked over SSH whether it still is, without the lock nor Vast. On
# 23 December 2026 twelve worktrees went one by one through that lock before each run: 7 to 35 s on average, 2 minutes at worst.
SEEN_S = env_float("HANGAR_RBUILD_SEEN_S", 600)
IMAGE = os.environ.get("HANGAR_RBUILD_IMAGE", "ubuntu:22.04")
SKIP = {int(x) for x in re.split(r"[\s,]+", os.environ.get("HANGAR_RBUILD_SKIP_MACHINES", "")) if x.isdigit()}
UNAVAILABLE = 75
LABEL = os.environ.get("HANGAR_RBUILD_LABEL", "hangar-rbuild" + (f"-{POOL_INDEX}" if POOL_INDEX else ""))  # another one (with another HANGAR_RBUILD_STATE) for a trial machine
EUROPE = set("AT BE BG CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LI LT LU LV MT NL NO PL PT RO RS SE SI SK".split())
ONSTART = ("mkdir -p /root/hb/state; if [ -f /root/hb/bin/watchdog.sh ]; then "
           "(setsid nohup bash /root/hb/bin/watchdog.sh >/dev/null 2>&1 </dev/null &); fi; true")
# Untracked files that never leave the PC, even when git does not ignore them.
DENY_TOP = {".git", ".claude", ".hangar", ".iabench", ".cursor", ".vscode", ".idea", ".ssh", ".aws", ".config", ".gnupg"}
DENY_NAME = re.compile(r"(^\.env|\.env$|\.pem$|\.key$|\.p12$|\.pfx$|^id_(rsa|dsa|ecdsa|ed25519)|credential|secret|token|\.netrc$)", re.I)
UNTRACKED_MAX = 16 << 20

# The CI's rust job on ubuntu-22.04 (.github/workflows/ci.yml), in its order; formatting is checked there on
# Windows only, which makes no difference to the result. The arm64 cross-check of hangar-node is left to the CI.
# `check --affected` (vm/affected.py) runs the same steps for the affected crates: `--workspace` becomes `-p <crate>` for
# each of them, `only` selects a crate, `only_if_files` selects changed paths, and fmt always runs.
# `beside`: what goes on while the steps after it run (of a test step, its programs once built), and `compiles`: the crates a step
# compiles that weigh so much that their own tests do not run meanwhile (vm/together.py). `as_built`: a test step whose programs
# start as soon as each is built (vm/flaky.py; HANGAR_RBUILD_AS_BUILT=0: once they all are).
CHECK_STEPS = [
    {"name": "fmt", "argv": ["cargo", "fmt", "--all", "--check"], "beside": True},
    {"name": "tooling tests", "argv": ["python3", "-B", "-m", "unittest", "discover", "-s", "scripts/remote/tests"],
     "only_if_files": ["scripts", ".github/workflows/ci.yml", "crates/hangar-engine/tests/agent_kind_checks.rs"],
     "beside": True},
    {"name": "clippy", "argv": ["cargo", "clippy", "--workspace", "--all-targets", "--locked", "--", "-D", "warnings"]},
    {"name": "clippy core headless", "argv": ["cargo", "clippy", "-p", "hangar-core", "--no-default-features", "--all-targets",
                                              "--locked", "--", "-D", "warnings"], "only": "hangar-core"},
    # --no-fail-fast, as the workspace's step: cargo then lists every target that failed, which vm/flaky.py runs once more
    {"name": "test core headless", "argv": ["cargo", "test", "-p", "hangar-core", "--no-default-features", "--locked",
                                            "--no-fail-fast"],
     "unset": ["ICED_TEST_BACKEND"], "only": "hangar-core", "beside": True},
    # It compiles hangar-core too, without its tests: 2 GB, beside the 1.3 GB of the programs above. So it has no `compiles`.
    {"name": "clippy webview engine", "argv": ["cargo", "clippy", "-p", "hangar-webview", "--all-targets", "--features", "engine",
                                               "--locked", "--", "-D", "warnings"], "only": "hangar-webview"},
    # As people get it: what only a test build has (the interface library's `test-support`) is not there. On 30 December
    # 2026 the app did not compile any more, for any system, and every check was green.
    {"name": "without tests", "argv": ["cargo", "check", "--workspace", "--locked"], "compiles": ["hangar-core"]},
    {"name": "test", "argv": ["cargo", "test", "--workspace", "--locked", "--no-fail-fast"], "beside": True, "as_built": True},
    # What this system's compiler never sees: the code of the others, checked from here (scripts/remote/other-systems), while
    # the tests run.
    {"name": "Windows and Mac", "argv": ["python3", "-B", "scripts/remote/other-systems", "--workspace"], "compiles": ["hangar-core"]},
]
# With a pool of machines, a check runs in two parts at the same time, on two of them (check_in_parts): the workspace's
# tests, which take as long as all the rest, and the rest.
CHECK_PARTS = {"lints and core": [s for s in CHECK_STEPS if s["name"] != "test"],
               "tests": [s for s in CHECK_STEPS if s["name"] == "test"]}


class Unavailable(Exception):
    """No build machine now: exit 75, never a local build."""


# ------------------------------------------------------------------------------------------------ small things
class Steady(io.RawIOBase):
    """A file descriptor written whole, however slowly it is read. ssh makes the stderr it is given non-blocking, and
    where stdout is the same pipe (as when Hangar runs a check) a full one then refuses a write instead of waiting: Python
    raises BlockingIOError, and a check whose tests all pass ends red."""

    def __init__(self, fd):
        self.fd = fd

    def fileno(self):
        return self.fd

    def isatty(self):
        return os.isatty(self.fd)

    def writable(self):
        return True

    def write(self, data):
        rest = memoryview(data).cast("B")
        size = len(rest)
        while rest:
            try:
                rest = rest[os.write(self.fd, rest):]
            except BlockingIOError:
                select.select([], [self.fd], [])
        return size


def steady_output():
    """Everything this program prints, through Steady."""
    for name in ("stdout", "stderr"):
        was = getattr(sys, name)
        was.flush()
        raw = Steady(was.fileno())
        setattr(sys, name, io.TextIOWrapper(io.BufferedWriter(raw), encoding=was.encoding, errors=was.errors,
                                            line_buffering=name == "stderr" or raw.isatty()))


def say(msg):
    print(f"[rbuild {time.strftime('%H:%M:%S')}] {msg}", file=sys.stderr, flush=True)


def jlog(event, **fields):
    os.makedirs(STATE, exist_ok=True)
    rec = {"time": datetime.datetime.now().isoformat(timespec="seconds"), "t": round(time.time(), 1), "event": event, **fields}
    with open(EVENTS, "a", encoding="utf-8") as f:
        f.write(json.dumps(rec) + "\n")


class UnderWay:
    """This run, noted from the moment it has a lane to its end. A call killed meanwhile (Hangar stops an outdated check
    with SIGKILL) can write nothing: the next one finds its note, whose lock went with the call, and journals it as
    stopped, which is neither a red nor a machine lost."""

    def __init__(self, **what):
        folder = os.path.join(STATE, "under-way")
        os.makedirs(folder, exist_ok=True)
        self.path = os.path.join(folder, f"{os.getpid()}-{time.time_ns()}.json")
        self.f = open(self.path, "w", encoding="utf-8")
        fcntl.flock(self.f, fcntl.LOCK_EX)
        self.f.write(json.dumps({"t": round(time.time(), 1), **what}))
        self.f.flush()

    def over(self):
        with contextlib.suppress(OSError):
            os.unlink(self.path)
        self.f.close()

    @staticmethod
    def journal_the_killed():
        for path in glob.glob(os.path.join(STATE, "under-way", "*.json")):
            with contextlib.suppress(OSError, ValueError), open(path, encoding="utf-8") as f:
                fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
                run = json.loads(f.read())
                os.unlink(path)  # before the line: two calls at once write it once
                jlog("build", **{"since" if k == "t" else k: v for k, v in run.items()}, stopped=True)


def jread(path=None):
    out = []
    try:
        with open(path or EVENTS, encoding="utf-8") as f:
            for line in f:
                try:
                    out.append(json.loads(line))
                except ValueError:
                    pass
    except OSError:
        pass
    return out


class Flock:
    def __init__(self, name, what, blocking=True):
        self.path, self.what, self.blocking = os.path.join(STATE, name), what, blocking

    def __enter__(self):
        os.makedirs(STATE, exist_ok=True)
        self.f = open(self.path, "a")
        try:
            fcntl.flock(self.f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            if not self.blocking:
                self.f.close()
                return None
            say(f"waiting: {self.what}")
            fcntl.flock(self.f, fcntl.LOCK_EX)
        return self

    def __exit__(self, *exc):
        if not self.f.closed:
            fcntl.flock(self.f, fcntl.LOCK_UN)
            self.f.close()
        return False


def midnight():
    return time.mktime(time.strptime(time.strftime("%Y-%m-%d"), "%Y-%m-%d"))


def gb(n):
    return f"{n / 1e9:.2f} GB"


def gb1(n):
    return f"{(n or 0) / 1e9:.1f} GB"


def pruned_text(items):
    return ", ".join(f"lane {p['lane']}'s {'incremental caches and examples' if p['what'] == 'incremental' else 'target'} ({gb1(p['bytes'])})"
                     if "lane" in p else f"{'the abandoned seed-out' if p['what'] == 'seed-out' else 'the older seed'} ({gb1(p['bytes'])})"
                     for p in items)


# ------------------------------------------------------------------------------------------------ Vast
SCRUB = re.compile(r"[0-9A-Za-z_\-]{32,}")
RATE_LIMIT = re.compile(r"too many requests|rate.?limit|(?:error|status|code|http)\D{0,12}\b429\b", re.I)


def vast(*args, parse=True, timeout=120):
    """The vastai CLI (the key comes from ~/.config/vastai or VAST_API_KEY). Its raw output is never printed: the
    creation's answer and some errors carry keys. The account is shared with aps5 and every worker calls it: a
    "too frequent" answer (HTTP 429, which comes back as JSON) is waited out, up to two minutes."""
    what = f"vastai {' '.join(args[:2])}"
    deadline = time.time() + 120
    attempt = 0
    while True:
        try:
            r = subprocess.run([VASTAI, *args, "--raw"], capture_output=True, text=True, timeout=timeout)
        except (OSError, subprocess.TimeoutExpired) as e:
            raise Unavailable(f"{what}: {e}")
        text = (r.stdout or "") + (r.stderr or "")
        try:
            data = json.loads(r.stdout)
        except ValueError:
            data = None
        error = isinstance(data, dict) and data.get("error") not in (None, False)
        limited = (error and (data.get("status_code") == 429 or "frequent" in str(data.get("msg", "")).lower())) \
            or (data is None and RATE_LIMIT.search(text))
        if not limited:
            break
        attempt += 1
        if time.time() > deadline:
            raise Unavailable(f"{what}: Vast keeps answering \"too many requests\"")
        time.sleep(min(20.0, 1.5 * 2 ** attempt) + (os.getpid() % 10) * 0.2)
    if r.returncode != 0:
        raise Unavailable(f"{what}: exit {r.returncode}: " + SCRUB.sub("<hidden>", text.strip())[-400:])
    if error:
        raise Unavailable(f"{what}: " + SCRUB.sub("<hidden>", str(data.get("msg") or data.get("error")))[:300])
    if not parse:
        return r.stdout
    if data is None:
        raise Unavailable(f"{what}: unreadable answer: " + SCRUB.sub("<hidden>", r.stdout.strip())[:300])
    return data


def _is_json(text):
    try:
        json.loads(text)
        return True
    except (ValueError, TypeError):
        return False


def make_label(state):
    return f"{LABEL} {int(time.time())} {state}"


FAMILY = "hangar-rbuild"  # every build machine of this tool, trial labels ("hangar-rbuild-trial-…") included


def parse_label(text):
    m = re.match(rf"^{FAMILY}(?:-[A-Za-z0-9_.-]+)? (\d+) (boot|busy|idle)\b", (text or "").strip())
    return {"epoch": int(m.group(1)), "state": m.group(2)} if m else None


def in_family(label):
    label = (label or "").strip()
    return label == FAMILY or label.startswith(FAMILY + " ") or label.startswith(FAMILY + "-")


def ours():
    return [i for i in vast("show", "instances") if (i.get("label") or "").startswith(LABEL + " ") or (i.get("label") or "") == LABEL]


def family():
    """Every machine of this tool, whatever its label: the reapers judge them all, so a trial machine (another
    HANGAR_RBUILD_LABEL) left behind goes too, and a new machine is not rented beside one."""
    return [i for i in vast("show", "instances") if in_family(i.get("label"))]


def set_label(iid, state, current=None):
    """The label carries the last use; rewriting it within 5 minutes with the same state is skipped (one API call
    less per run: the reapers count in hours)."""
    lab = parse_label(current) if current else None
    if lab and lab["state"] == state and time.time() - lab["epoch"] < 300:
        return
    try:
        text = make_label(state)
        vast("label", "instance", str(iid), text, parse=False)
        seen_label(iid, text)
    except Unavailable as e:
        say(f"label of {iid} not refreshed ({e}): the reapers judge it by the previous one")


def country(geo):
    m = re.search(r"\b([A-Z]{2})\s*$", geo or "")
    return m.group(1) if m else "?"


def machine(inst):
    ports = (inst.get("ports") or {}).get("22/tcp") or []
    public = (inst.get("public_ipaddr") or "").strip()
    if ports and public:
        host, port = public, int(ports[0].get("HostPort") or 0)
    else:
        host, port = inst.get("ssh_host"), int(inst.get("ssh_port") or 0)
    return {"id": inst["id"], "host": host, "port": port, "dph": float(inst.get("dph_total") or 0), "label": inst.get("label"),
            "down_cost": float(inst.get("inet_down_cost") or 0), "up_cost": float(inst.get("inet_up_cost") or 0)}


def cpu_factor(name):
    """Throughput of one of the offer's threads for a Rust build, 1.0 for a recent core."""
    n = (name or "").replace("®", "").replace("™", "")
    m = re.search(r"Ryzen (?:Threadripper (?:PRO )?)?(?:\d )?(\d)\d{3}", n)
    if m:
        return 1.0 if int(m.group(1)) >= 5 else 0.8
    m = re.search(r"EPYC \w{3}(\d)", n)
    if m:
        return 1.0 if int(m.group(1)) >= 3 else 0.8
    if "Core Ultra" in n:
        return 1.0
    m = re.search(r"i\d-(\d{4,5})", n)
    if m:
        gen = int(m.group(1)[:2]) if len(m.group(1)) == 5 else int(m.group(1)[0])
        return 1.0 if gen >= 12 else 0.85 if gen >= 10 else 0.65
    if re.search(r"Xeon.*(Gold|Platinum|Silver) \d[3-9]\d\d", n):
        return 0.8
    return 0.6


def search_offers(seed_gb=None):
    if seed_gb is None:
        seed_gb = seed_size() / 1e9
    q = (f"verified=true rentable=true reliability>0.98 cpu_cores_effective>={MIN_THREADS} cpu_ram>={MIN_RAM_GB} "
         f"disk_space>={DISK_GB} inet_down>=200 inet_up>=100 cpu_arch=amd64 dph<={MAX_DPH} disk_bw>=400")
    offers = vast("search", "offers", q, "-o", "dph", "--storage", str(DISK_GB), "--limit", "400", timeout=180)
    keep = []
    for o in offers:
        if o.get("machine_id") in SKIP or float(o.get("storage_cost") or 9) > MAX_STORAGE:
            continue
        o["_country"] = country(o.get("geolocation"))
        if o["_country"] not in EUROPE and os.environ.get("HANGAR_RBUILD_ANYWHERE") != "1":
            continue
        # A warm build is mostly serial (one crate, then the links): a thread's speed counts twice, their number once.
        threads = min(48.0, float(o.get("cpu_cores_effective") or 1))
        o["_speed"] = threads * cpu_factor(o.get("cpu_name")) ** 2
        # $ for a two-hour session (machine and disk, dph_total) plus the seed's upload, per unit of build speed
        o["_score"] = (float(o["dph_total"]) * 2 + seed_gb * float(o.get("inet_down_cost") or 0)) / o["_speed"]
        keep.append(o)
    keep.sort(key=lambda o: o["_score"])
    return keep


def offer_text(o):
    return (f"offer {o['id']} (machine {o.get('machine_id')}, {o.get('geolocation')}): {(o.get('cpu_name') or '').strip()}, "
            f"{o.get('cpu_cores_effective', 0):.0f} threads, {o.get('cpu_ram', 0) / 1024:.0f} GB, {o['dph_total']:.3f} $/h "
            f"(storage {o.get('storage_cost', 0):.2f} $/GB-month), traffic {o.get('inet_down_cost', 0):.4f}/{o.get('inet_up_cost', 0):.4f} $/GB "
            f"down/up, {o.get('inet_down', 0):.0f}/{o.get('inet_up', 0):.0f} Mb/s, reliability {o.get('reliability2', o.get('reliability', 0)):.3f}")


# ------------------------------------------------------------------------------------------------ cost and guard
def spend_today(live=None, journal=None):
    """This machine's spend today from its journal: each instance's hours today at its $/h (machine and disk), plus the
    traffic of the seeds and the source syncs at the host's prices."""
    day0, now = midnight(), time.time()
    insts, traffic = {}, 0.0
    for e in jread() if journal is None else journal:
        if e["event"] == "create":
            insts[e["id"]] = {"dph": e.get("dph", 0.0), "start": e["t"], "end": None}
        elif e["event"] == "destroy" and e.get("id") in insts:
            insts[e["id"]]["end"] = e.get("at", e["t"])
        elif e["event"] in ("transfer", "build") and e["t"] >= day0:
            traffic += e.get("traffic_usd", 0.0)
    hours = usd = 0.0
    for i in insts.values():
        h = max(0.0, (i["end"] or now) - max(i["start"], day0)) / 3600
        hours += h
        usd += h * i["dph"]
    return usd + traffic, hours, traffic


def guard(dph):
    usd, hours, _ = spend_today()
    if usd + dph > GUARD:
        raise Unavailable(f"budget guard: {usd:.2f} $ spent today ({hours:.1f} h of build machine) + {dph:.2f} $ for one more hour "
                          f"> {GUARD:.2f} $ (HANGAR_RBUILD_GUARD)")


def pooled():
    """Whether this call picks its machine in the pool: a call that names its state or its label has picked one."""
    return POOL > 1 and not (os.environ.get("HANGAR_RBUILD_STATE") or os.environ.get("HANGAR_RBUILD_LABEL"))


def has_room(k):
    """Whether the day's budget of the pool's machine `k` holds one more hour of it, as its own guard will ask."""
    journal = jread(os.path.join(machine_env(k)["HANGAR_RBUILD_STATE"], os.path.basename(EVENTS)))
    dph = next((float(e.get("dph") or 0) for e in reversed(journal) if e["event"] == "create"), 0) or MAX_DPH
    return spend_today(journal=journal)[0] + dph <= GUARD


def move_to_room(argv):
    """A worktree whose machine has spent its day goes to the next one of the pool that has not: a budget stops a machine,
    never the checks of the worktrees that fell on it. With no room anywhere it stays, and its guard says why."""
    if not pooled() or has_room(POOL_INDEX):
        return
    k = next((k for k in ((POOL_INDEX + d) % POOL for d in range(1, POOL)) if has_room(k)), None)
    if k is None:
        return
    say(f"machine {POOL_INDEX} has spent its {GUARD:.2f} $ of the day: machine {k} takes this run")
    sys.stdout.flush()
    sys.stderr.flush()
    os.execve(sys.executable, [sys.executable, "-I", os.path.abspath(__file__), *argv], {**os.environ, "HANGAR_RBUILD_POOL_INDEX": str(k)})


def reconcile(live):
    """Instances of the journal that are gone (destroyed by the GitHub reaper, or by Vast): their end is noted."""
    ids = {i["id"] for i in live}
    ended = {e["id"] for e in jread() if e["event"] == "destroy"}
    last_use = {}
    for e in jread():
        if e.get("id") is not None:
            last_use[e["id"]] = e["t"]
    for e in jread():
        if e["event"] == "create" and e["id"] not in ended and e["id"] not in ids:
            at = min(time.time(), last_use.get(e["id"], e["t"]) + (IDLE_MIN + 15) * 60)
            jlog("destroy", id=e["id"], at=round(at, 1), reason="gone: destroyed elsewhere (GitHub reaper, Vast or by hand)")


# ------------------------------------------------------------------------------------------------ ssh and rsync
def ensure_key():
    if not os.path.exists(KEY):
        os.makedirs(os.path.dirname(KEY), mode=0o700, exist_ok=True)
        subprocess.run(["ssh-keygen", "-q", "-t", "ed25519", "-N", "", "-C", "hangar-rbuild", "-f", KEY], check=True)
    return open(KEY + ".pub").read().strip()


def control_dir():
    """Where the shared SSH connections' sockets go: a socket's path may not exceed 108 bytes, which a state folder
    under a long XDG_STATE_HOME would."""
    run = os.environ.get("XDG_RUNTIME_DIR")
    d = os.path.join(run, "hangar-rbuild") if run and os.path.isdir(run) else f"/tmp/hangar-rbuild-{os.getuid()}"
    os.makedirs(d, mode=0o700, exist_ok=True)
    return d


def state_of(label):
    """The state folder whose key opens the machine with this label. Each machine of the pool was rented with the key of
    its own folder, and `status` and the reapers reach them all. This call's own for its machine, for one whose folder has
    no key here, and for any other label (a trial machine's folder is not known from its name)."""
    name = ((label or "").strip().split(" ") or [""])[0]
    pooled = re.fullmatch(r"hangar-rbuild(?:-(\d+))?", name)
    if name == LABEL or not pooled:
        return STATE
    state = machine_env(int(pooled.group(1) or 0))["HANGAR_RBUILD_STATE"]
    return state if os.path.exists(os.path.join(state, "ssh", "id_ed25519")) else STATE


def ssh_opts(m):
    state = state_of(m.get("label"))
    return ["-i", os.path.join(state, "ssh", "id_ed25519"), "-o", "IdentitiesOnly=yes",
            "-o", f"UserKnownHostsFile={state}/ssh/known_hosts-{m['id']}",
            "-o", "StrictHostKeyChecking=accept-new", "-o", "BatchMode=yes", "-o", "ConnectTimeout=15",
            "-o", "ServerAliveInterval=15", "-o", "ServerAliveCountMax=8", "-o", "LogLevel=ERROR",
            "-o", "ControlMaster=auto", "-o", f"ControlPath={control_dir()}/%C", "-o", "ControlPersist=120", "-p", str(m["port"])]


def ssh(m, command, timeout=None, data=None):
    try:
        return subprocess.run(["ssh", *ssh_opts(m), f"root@{m['host']}", command], input=data, capture_output=True, text=True,
                              stdin=None if data is not None else subprocess.DEVNULL, timeout=timeout)
    except subprocess.TimeoutExpired:
        return subprocess.CompletedProcess([], 124, "", f"no answer in {timeout} s")


def rsync(m, args, what):
    e = "ssh " + " ".join(shlex.quote(a) for a in ssh_opts(m))
    r = subprocess.run(["rsync", "-e", e, "--stats", *args], capture_output=True, text=True, stdin=subprocess.DEVNULL)
    if r.returncode not in (0, 24):
        raise Unavailable(f"rsync ({what}) exit {r.returncode}: {(r.stderr or r.stdout).strip()[-400:]}")
    sent = re.search(r"Total bytes sent: ([\d,.]+)", r.stdout)
    recv = re.search(r"Total bytes received: ([\d,.]+)", r.stdout)
    num = lambda x: int(re.sub(r"[,.]", "", x.group(1))) if x else 0  # noqa: E731
    return num(sent), num(recv)


def remote_tagged(out, tag):
    for line in out.splitlines():
        k = line.find(f"@@HB-{tag} ")
        if k >= 0:
            return json.loads(line[k + len(tag) + 6:])
    return None


# ------------------------------------------------------------------------------------------------ the instance
def show(iid):
    try:
        r = vast("show", "instance", str(iid))
        return r[0] if isinstance(r, list) else r
    except Unavailable:
        return None


def destroy(inst_or_id, reason):
    iid = inst_or_id["id"] if isinstance(inst_or_id, dict) else inst_or_id
    say(f"destroying instance {iid}: {reason}")
    if seen_read().get("machine", {}).get("id") == iid:
        with contextlib.suppress(OSError):
            os.unlink(os.path.join(STATE, "seen.json"))
    try:
        out = vast("destroy", "instance", str(iid), "-y", parse=False)
    except Unavailable as e:
        if "not found" not in str(e).lower() and "404" not in str(e):
            raise
        out = ""
    if "Aborted" in out:
        raise Unavailable(f"vastai refused to destroy {iid}")
    jlog("destroy", id=iid, reason=reason)


def wait_running(iid, seconds=600):
    t0, last = time.time(), None
    while time.time() - t0 < seconds:
        inst = show(iid)
        st = (inst or {}).get("actual_status")
        msg = ((inst or {}).get("status_msg") or "").strip()[:120]
        if (st, msg) != last:
            say(f"instance {iid}: {st or 'scheduling'}{' — ' + msg if msg else ''}")
            last = (st, msg)
        if inst and st == "running" and machine(inst)["port"]:
            return inst
        if inst and st in ("exited", "offline") and time.time() - t0 > 60:
            raise Unavailable(f"instance {iid} is {st}: {msg}")
        time.sleep(5)
    raise Unavailable(f"instance {iid} not running after {seconds} s")


def wait_ssh(m, seconds=240):
    t0, info = time.time(), ""
    while time.time() - t0 < seconds:
        r = ssh(m, "echo ok", timeout=30)
        if r.returncode == 0 and "ok" in r.stdout:
            return
        info = (r.stderr or "").strip()[-200:]
        time.sleep(5)
    raise Unavailable(f"SSH to {m['host']}:{m['port']} not answering after {seconds} s: {info}")


def vm_hash():
    """Of the box's scripts, the files of vm/ (a __pycache__ that importing one of them leaves here is not one)."""
    h = hashlib.sha256()
    for name in sorted(os.listdir(VM_DIR)):
        if os.path.isfile(os.path.join(VM_DIR, name)):
            h.update(name.encode() + b"\0" + open(os.path.join(VM_DIR, name), "rb").read())
    return h.hexdigest()[:16]


def provision_hash():
    return hashlib.sha256(open(os.path.join(VM_DIR, "provision.sh"), "rb").read()).hexdigest()[:16]


# The box's scripts, a folder for each version (v/<vm_hash()>/bin): worktrees of different versions share a box, and a run reads
# its scripts one after the other as it goes. In one folder for all, /root/hb/bin, a run found another version's flaky.py beside
# its own together.py and died (31 December 2026). A worktree from before still uses that folder, alone; this one only puts there,
# once, what is started from there whatever the version (STAYS).
BOX = "/root/hb"
STAYS = ("watchdog.sh", "rustc-threads.sh")
# The watchdog of a machine set up before looks for this among the processes to know that a run goes on.
SEEN_BY_WATCHDOG = "as:/root/hb/bin/remote.py"


def box_script(command, version=None):
    """The command line of this checkout's remote.py on the box."""
    word = command.split()[0]
    mark = f" {SEEN_BY_WATCHDOG} {word}" if word in ("run", "seed-out") else ""
    return f"python3 {BOX}/v/{version or vm_hash()}/bin/remote.py {command}{mark}"


def tools_asked(version):
    """The shell line that says what the box has (tools_there), and that this version is still used."""
    return (f"echo =$(cat {BOX}/state/provisioned 2>/dev/null); touch -c {BOX}/v/{version}; "
            f"echo =$(test -f {BOX}/v/{version}/bin/remote.py && echo {version})")


def send_tools(m):
    """This checkout's scripts, whole or not at all: beside, then under their name. Those of a day ago that nothing uses go."""
    for _ in range(3):
        version, beside = vm_hash(), f"{BOX}/v/.new-{os.getpid()}-{time.time_ns()}"
        ssh(m, f"mkdir -p {beside}/bin", timeout=30)
        rsync(m, ["-r", "--chmod=F755", "--exclude=__pycache__", VM_DIR + "/", f"root@{m['host']}:{beside}/bin/"], "box scripts")
        if vm_hash() == version:  # else changed here meanwhile: what went is of no version
            break
    else:
        raise Unavailable("the box's scripts (scripts/remote/vm) change while they are sent")
    r = ssh(m, f"""cd {BOX}/v && touch {beside} || exit 1
[ -f {version}/bin/remote.py ] || rm -rf {version}
mv -T {beside} {version} 2>/dev/null || rm -rf {beside}
mkdir -p {BOX}/bin
for f in {' '.join(STAYS)}; do
  [ -e {BOX}/bin/$f ] || {{ cp {version}/bin/$f {BOX}/bin/.$f.$$ && mv {BOX}/bin/.$f.$$ {BOX}/bin/$f; }}
done
python3 {version}/bin/remote.py old-tools; [ -f {version}/bin/remote.py ]""", timeout=60)
    if r.returncode != 0:
        raise Unavailable(f"the box's scripts could not be put in place: {(r.stderr or r.stdout).strip()[-300:]}")


def tools_there(out):
    """What tools_asked() printed: [the setup the box had, this version of the scripts], "" for what it does not have."""
    return ([line[1:].strip() for line in out.splitlines() if line.startswith("=")] + ["", ""])[:2]


def ensure_tools(m):
    """Provisioning (once per instance) and the box's scripts (whenever they change here)."""
    r = ssh(m, tools_asked(vm_hash()), timeout=60)
    if r.returncode != 0:
        raise Unavailable(f"SSH: {r.stderr.strip()[-300:]}")
    provisioned, scripts = tools_there(r.stdout)
    if provisioned != provision_hash():
        t0 = time.time()
        say("provisioning the box (apt packages, mold, Rust): ~2-4 min, once per instance")
        p = subprocess.run(["ssh", *ssh_opts(m), f"root@{m['host']}", "bash -s"], stdin=open(os.path.join(VM_DIR, "provision.sh"), "rb"),
                           stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        for line in p.stdout.splitlines():
            if line.startswith("[rbuild-box]"):
                say(line[13:])
        if p.returncode != 0:
            print(p.stdout[-3000:], file=sys.stderr)
            raise Unavailable(f"provisioning failed (exit {p.returncode})")
        ssh(m, f"echo {provision_hash()} > /root/hb/state/provisioned", timeout=30)
        jlog("provision", id=m["id"], s=round(time.time() - t0, 1))
    if scripts != vm_hash():
        send_tools(m)
    ssh(m, "(setsid nohup bash /root/hb/bin/watchdog.sh >/dev/null 2>&1 </dev/null &) ; true", timeout=30)


def hello(m):
    r = ssh(m, box_script(f"hello {int(IDLE_MIN)}"), timeout=60)
    info = remote_tagged(r.stdout, "HELLO") if r.returncode == 0 else None
    if info is None:
        raise Unavailable(f"the box does not answer: {(r.stderr or r.stdout).strip()[-300:]}")
    return info


def create_fresh():
    pool = {"hangar-rbuild"} | {f"hangar-rbuild-{k}" for k in range(1, POOL)}
    other = [i for i in family() if ((i.get("label") or "").strip().split(" ") or [""])[0] not in pool]
    if other:
        raise Unavailable(f"another build machine ({other[0].get('label')}, instance {other[0]['id']}) is up: one machine "
                          f"at a time. Destroy it (rbuild reap, or vastai destroy instance {other[0]['id']}) or use it")
    offers = search_offers()
    if not offers:
        raise Unavailable(f"no Vast offer in Europe with {MIN_THREADS}+ threads, {MIN_RAM_GB}+ GB, {DISK_GB} GB of disk under "
                          f"{MAX_DPH} $/h (HANGAR_RBUILD_MAX_DPH, HANGAR_RBUILD_MIN_THREADS…)")
    guard(float(offers[0]["dph_total"]))
    pub = ensure_key()
    for o in offers[:3]:
        say("renting " + offer_text(o))
        t0 = time.time()
        boot = make_label("boot")
        try:
            r = vast("create", "instance", str(o["id"]), "--image", IMAGE, "--disk", str(DISK_GB), "--ssh", "--direct",
                     "--label", boot, "--onstart-cmd", ONSTART, "--cancel-unavail", timeout=180)
        except Unavailable as e:
            r = {"error": str(e)}
        iid = r.get("new_contract") if isinstance(r, dict) else None
        if not iid:
            # an unreadable answer may still have rented one: it would carry our label
            ghost = next((i for i in ours() if (i.get("label") or "") == boot), None)
            if ghost is None:
                say(f"refused: {r.get('error', 'no instance id in the answer') if isinstance(r, dict) else r}")
                continue
            iid = ghost["id"]
        jlog("create", id=iid, offer=o["id"], machine_id=o.get("machine_id"), dph=float(o["dph_total"]),
             storage_cost=o.get("storage_cost"), down_cost=o.get("inet_down_cost"), up_cost=o.get("inet_up_cost"),
             cpu=(o.get("cpu_name") or "").strip(), threads=o.get("cpu_cores_effective"), ram_gb=round(o.get("cpu_ram", 0) / 1024),
             disk_gb=DISK_GB, geo=o.get("geolocation"))
        try:
            vast("attach", "ssh", str(iid), pub, parse=False)
            inst = wait_running(iid)
            m = machine(inst)
            wait_ssh(m)
            jlog("running", id=iid, s=round(time.time() - t0, 1))
            say(f"instance {iid} up in {time.time() - t0:.0f} s ({m['host']}:{m['port']})")
            pusher = None
            rsync_ok = ssh(m, "command -v rsync >/dev/null || { apt-get update -qq && DEBIAN_FRONTEND=noninteractive "
                          "apt-get install -y -qq --no-install-recommends rsync; } >/dev/null 2>&1", timeout=600)
            if seed_info() and rsync_ok.returncode != 0:
                say("rsync not installable before the setup: the seed waits for it")
                ensure_tools(m)
            if seed_info():
                say(f"seeding the box from ~/.cache/hangar-rbuild/seed ({gb(seed_info().get('bytes', 0))} on disk) during its setup")
                pusher = SeedPush(m)
                pusher.start()
            else:
                say("no seed mirror yet in ~/.cache/hangar-rbuild/seed: this box builds cold, and fills it afterwards")
            ensure_tools(m)
            info = hello(m)
            if pusher:
                pusher.finish(info)
            return m
        except Unavailable as e:
            say(f"instance {iid} unusable: {e}")
            try:
                destroy(iid, f"unusable at creation: {str(e)[:120]}")
            except Unavailable as e2:
                say(f"destroy of {iid} failed, the reapers will retry: {e2}")
    raise Unavailable("no offer could be rented and reached (three tried)")


def seen_read():
    """The machine the last call found good and when, {} when there is none."""
    try:
        with open(os.path.join(STATE, "seen.json"), encoding="utf-8") as f:
            seen = json.load(f)
        return seen if seen["t"] and {"id", "host", "port", "dph"} <= seen["machine"].keys() else {}
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        return {}


def seen_write(m, t):
    path = os.path.join(STATE, "seen.json")
    try:
        with open(f"{path}.{os.getpid()}", "w", encoding="utf-8") as f:
            json.dump({"t": t, "machine": m}, f)
        os.replace(f.name, path)
    except OSError:
        pass  # the next call looks at Vast, as without the note


def seen_label(iid, text):
    """The label just written on the instance, so that the next call knows whether it has to write it again."""
    seen = seen_read()
    if seen.get("machine", {}).get("id") == iid:
        seen_write({**seen["machine"], "label": text}, seen["t"])


def seen_machine(state):
    """The machine another call found good less than SEEN_S ago, when it still answers with this checkout's box scripts
    and its watchdog up; None: ensure_instance looks at everything. Its label is refreshed beside the run: the reaper
    counts in hours, and what destroys a machine always looks at the label Vast has."""
    seen = seen_read()
    if not 0 <= time.time() - seen.get("t", 0) < SEEN_S:
        return None
    m = seen["machine"]
    try:
        version = vm_hash()
        r = ssh(m, f"{tools_asked(version)}; {box_script(f'hello {int(IDLE_MIN)}', version)}", timeout=20)
        info = remote_tagged(r.stdout, "HELLO") if r.returncode == 0 else None
    except ValueError:
        return None
    if not info or info.get("retired") or not info.get("watchdog") \
            or tools_there(r.stdout) != [provision_hash(), version]:
        return None
    threading.Thread(target=set_label, args=(m["id"], state, m.get("label"))).start()
    return m


def ensure_instance(state="busy"):
    """A running, reachable, provisioned box, its label set to `state` (and its last use to now) before the lock
    that keeps the reaper out is released; Unavailable otherwise. A machine seen good a moment ago is taken at once."""
    m = seen_machine(state)
    if m:
        return m
    with Flock("instance.lock", "another call is starting the build machine"):
        m = seen_machine(state)  # found good by the call this one waited for
        if m:
            return m
        live = ours()
        reconcile(live)
        good = None
        for inst in sorted(live, key=lambda i: i.get("start_date") or 0, reverse=True):
            st = inst.get("actual_status")
            age = time.time() - (inst.get("start_date") or time.time())
            if good is None and st == "running":
                m = machine(inst)
                ok = m["port"] and ssh(m, "true", timeout=40).returncode == 0
                if not ok and m["port"]:
                    # rented by a caller with another key (another HOME): ours is added, then tried again
                    try:
                        vast("attach", "ssh", str(inst["id"]), ensure_key(), parse=False)
                        time.sleep(3)
                        ok = ssh(m, "true", timeout=40).returncode == 0
                    except Unavailable:
                        pass
                if ok:
                    good = m
                    continue
                if age > 600:
                    destroy(inst, "running but unreachable over SSH")
            elif st in ("exited", "offline", "stopped") or inst.get("intended_status") == "stopped":
                destroy(inst, f"{st}: never kept stopped")
            elif st != "running" and age > 900:
                destroy(inst, f"{st or 'scheduling'} for {age / 60:.0f} min")
        if good:
            guard(good["dph"])
            ensure_tools(good)
            info = hello(good)
            if info.get("retired"):
                destroy(good, "its watchdog stopped the build service (no contact for an hour)")
            else:
                seen_write(good, time.time())
                set_label(good["id"], state, good.get("label"))
                return good
        m = create_fresh()
        seen_write(m, time.time())
        set_label(m["id"], state)
        return m


# ------------------------------------------------------------------------------------------------ seed mirror
def seed_info():
    try:
        return json.load(open(os.path.join(SEED, "seed.json")))
    except (OSError, ValueError):
        return None


def seed_size():
    info = seed_info()
    return (info or {}).get("bytes", 0)


def seed_stale(key, rustc):
    """Worth a pull: no mirror, another rustc (the mirror would be useless), or other dependencies and a mirror over
    12 hours old. Branches with different Cargo.lock files would otherwise make it follow each check back and forth.
    HANGAR_RBUILD_MIRROR=0 keeps none: a build machine that stays, a container of this computer, starts from its own seed,
    and the mirror would only be 30 GB of it a second time."""
    if os.environ.get("HANGAR_RBUILD_MIRROR") == "0":
        return False
    info = seed_info()
    if not info:
        return True
    if rustc and (info.get("rustc") or "").splitlines()[:1] != [rustc]:
        return True
    return bool(key) and key != info.get("key") and time.time() - info.get("pulled", 0) > 12 * 3600


class SeedPush(threading.Thread):
    """The mirror goes up while the box installs its packages and toolchain: the PC's upload, not the box, is the
    slow part (1.4 GB compressed). seed-in, once the box is provisioned, makes it what empty lanes start from."""

    def __init__(self, m):
        super().__init__(daemon=True)
        self.m, self.info, self.sent, self.error, self.s = m, seed_info(), 0, None, 0.0

    def run(self):
        m, t0 = self.m, time.time()
        z = ["-a", "--mkpath", "--compress", "--compress-choice=zstd", "--compress-level=6"]
        try:
            s1, _ = rsync(m, [*z, SEED + "/registry/", f"root@{m['host']}:/root/.cargo/registry/"], "seed registry")
            s2, _ = rsync(m, [*z, SEED + "/target/", f"root@{m['host']}:/root/hb/seed-in/target/"], "seed target")
            s3, _ = rsync(m, [os.path.join(SEED, "hb-seed.json"), f"root@{m['host']}:/root/hb/seed-in/hb-seed.json"], "seed tag")
            self.sent = s1 + s2 + s3
        except Unavailable as e:
            self.error = e
        self.s = time.time() - t0

    def finish(self, box):
        self.join()
        m = self.m
        if self.error:
            say(f"seed not pushed ({self.error}): cold build")
            return
        usd = self.sent / 1e9 * m["down_cost"]
        jlog("transfer", id=m["id"], what="seed push", bytes=self.sent, s=round(self.s, 1), traffic_usd=round(usd, 5))
        rustc = (box.get("rustc") or [""])[0]
        if (self.info.get("rustc") or "").splitlines()[:1] != [rustc]:
            say(f"seed pushed ({gb(self.sent)}) but built by {(self.info.get('rustc') or '?').splitlines()[0]}, the box has {rustc}: "
                "cold build (another Rust); the next check refreshes the mirror")
        r = ssh(m, box_script("seed-in"), timeout=300)
        if r.returncode != 0:
            say(f"seed not installed: {(r.stderr or r.stdout).strip()[-300:]}")
            return
        say(f"seed pushed: {gb(self.sent)} over the network in {self.s:.0f} s, alongside the setup ({usd:.3f} $ of traffic)")


def seed_pull(m, lane):
    """The mirror follows the box: the dependency artifacts of a lane that ran the whole check, and the registry.
    Once pulled, the box's /root/hb/seed-out becomes its seed (in place of the older one): one copy on its disk."""
    if os.environ.get("HANGAR_RBUILD_MIRROR") == "0":
        return say("no seed mirror on this computer (HANGAR_RBUILD_MIRROR=0): nothing pulled")
    with Flock("seed.lock", "another seed pull"):
        t0 = time.time()
        r = ssh(m, box_script(f"seed-out {int(lane)} {MIN_FREE_GB:g} {MIN_FREE_PCT:g}"), timeout=1800)
        out = remote_tagged(r.stdout, "SEED") if r.returncode == 0 else None
        if out is None:
            raise Unavailable(f"seed-out: {(r.stderr or r.stdout).strip()[-300:]}")
        space = out.get("disk") or {}
        if space.get("pruned"):
            say(f"box disk short before the seed's copy: pruned {pruned_text(space['pruned'])}")
            jlog("prune", id=m["id"], reason="disk guard (seed-out)", free=space["free"], free_after=space["free_after"],
                 need=space["need"], total=space["total"], items=space["pruned"], busy=space.get("busy", []), ok=space["ok"])
        os.makedirs(SEED, exist_ok=True)
        tag = os.path.join(SEED, "seed.json")
        if os.path.exists(tag):
            os.remove(tag)  # a half-updated mirror is never pushed
        _, r1 = rsync(m, ["-a", "--delete", "--mkpath", "--compress", "--compress-choice=zstd", f"root@{m['host']}:/root/hb/seed-out/target/", SEED + "/target/"], "seed target")
        _, r2 = rsync(m, ["-a", "--delete", "--mkpath", "--compress", "--compress-choice=zstd", f"root@{m['host']}:/root/.cargo/registry/index/", SEED + "/registry/index/"], "seed index")
        _, r3 = rsync(m, ["-a", "--delete", "--mkpath", f"root@{m['host']}:/root/.cargo/registry/cache/", SEED + "/registry/cache/"], "seed crates")
        _, r4 = rsync(m, [f"root@{m['host']}:/root/hb/seed-out/hb-seed.json", os.path.join(SEED, "hb-seed.json")], "seed tag")
        size = int(subprocess.run(["du", "-sb", SEED], capture_output=True, text=True).stdout.split()[0])
        got = r1 + r2 + r3 + r4
        usd = got / 1e9 * m["up_cost"]
        with open(tag + ".tmp", "w") as f:
            json.dump({"key": out["key"], "rustc": out["rustc"], "bytes": size, "pulled": time.time(), "from": m["id"],
                       "worktree": out.get("worktree", "")}, f)
        os.replace(tag + ".tmp", tag)
        jlog("transfer", id=m["id"], what="seed pull", bytes=got, s=round(time.time() - t0, 1), traffic_usd=round(usd, 5),
             seed_bytes=size, key=out["key"])
        say(f"seed mirror refreshed: {gb(size)} on disk, {gb(got)} over the network in {time.time() - t0:.0f} s ({usd:.3f} $)")
        r = ssh(m, box_script(f"seed-pulled {out.get('created', 0)!r}"), timeout=300)
        done = remote_tagged(r.stdout, "PULLED") if r.returncode == 0 else None
        if done is None:
            say(f"/root/hb/seed-out left on the box (the disk guard removes it once abandoned): {(r.stderr or r.stdout).strip()[-200:]}")
        elif done.get("promoted"):
            say(f"/root/hb/seed-out is now the box's seed: {gb1(done['freed'])} of older seed freed, {gb1(done['free'])} free")
            jlog("prune", id=m["id"], reason="seed pulled: seed-out replaced the older seed", free_after=done["free"],
                 total=done["total"], items=[{"what": "seed", "bytes": done["freed"]}], ok=True)


# ------------------------------------------------------------------------------------------------ a run
def toplevel():
    r = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True)
    if r.returncode != 0:
        print("rbuild: run it from inside a git worktree of Hangar", file=sys.stderr)
        sys.exit(2)
    top = r.stdout.strip()
    if not os.path.isfile(os.path.join(top, "Cargo.toml")):
        print(f"rbuild: {top} has no Cargo.toml", file=sys.stderr)
        sys.exit(2)
    return top


def outside_crate(args):
    """The folder name of a crate kept out of the workspace (listed in the root Cargo.toml's `exclude`, such as
    crates/hangar-servo-view) when `--manifest-path` names it, else None. Such a crate has its own Cargo.lock: its
    build goes to a target of its own inside the lane's (`../target/outside/<name>` from the lane's copy of the
    worktree, where vm/remote.py runs cargo), never in target/debug, which the seed mirror copies to the PC and to
    every new lane, and the disk guard frees it with the lane's target."""
    path = None
    for i, a in enumerate(args):
        if a == "--":
            break
        if a == "--manifest-path" and i + 1 < len(args):
            path = args[i + 1]
        elif a.startswith("--manifest-path="):
            path = a.split("=", 1)[1]
    if not path:
        return None
    # Only the PC needs tomllib. The lane runs the planner tests on Python 3.10.
    import tomllib

    try:
        with open(os.path.join(toplevel(), "Cargo.toml"), "rb") as f:
            excluded = tomllib.load(f).get("workspace", {}).get("exclude", [])
    except (OSError, ValueError):
        return None
    crate = posixpath.normpath(posixpath.dirname(path) or ".")
    return posixpath.basename(crate) if crate in {posixpath.normpath(e) for e in excluded} else None


def file_list(top):
    """Tracked files, and untracked ones git does not ignore: what `git add -A` would see, minus anything that looks
    like a secret or lives in a tool's folder. Never .git, target/ or ignored files."""
    def ls(*a):
        r = subprocess.run(["git", "-C", top, "ls-files", "-z", *a], capture_output=True)
        if r.returncode != 0:
            raise SystemExit(f"git ls-files: {r.stderr.decode(errors='replace').strip()}")
        return [x.decode("utf-8", "surrogateescape") for x in r.stdout.split(b"\0") if x]
    files, skipped = [], []
    for rel in ls("-c"):
        p = os.path.join(top, rel)
        if os.path.islink(p) or os.path.isfile(p):
            files.append(rel)
    for rel in ls("-o", "--exclude-standard"):
        p = os.path.join(top, rel)
        first = rel.split("/", 1)[0]
        ok = (os.path.islink(p) or (os.path.isfile(p) and os.path.getsize(p) <= UNTRACKED_MAX)) and first not in DENY_TOP \
            and not any(DENY_NAME.search(part) for part in rel.split("/"))
        (files if ok else skipped).append(rel)
    return files, skipped


def worktree_key(top):
    real = os.path.realpath(top)
    return f"{os.path.basename(real)[:40]}-{hashlib.sha1(real.encode()).hexdigest()[:8]}"


def spawn(*args):
    os.makedirs(STATE, exist_ok=True)
    log = open(os.path.join(STATE, "background.log"), "a")
    subprocess.Popen([sys.executable, os.path.abspath(__file__), *args], stdin=subprocess.DEVNULL, stdout=log, stderr=log,
                     start_new_session=True, close_fds=True)


def git_out(top, *args):
    r = subprocess.run(["git", "-C", top, *args], capture_output=True)
    return r.returncode, r.stdout


def content_tree(top):
    """The worktree's content as it is now, as the id of a git tree: tracked files, and untracked ones git does not ignore,
    so that two runs of the same content are told apart from two runs after an edit. Made with a copy of the index and an
    object folder of its own: neither the worktree's index nor the repository gains anything. None when git cannot say."""
    rc, out = git_out(top, "rev-parse", "--path-format=absolute", "--git-path", "index", "--git-path", "objects")
    paths = out.decode("utf-8", "surrogateescape").splitlines()
    if rc != 0 or len(paths) != 2:
        return None
    try:
        with tempfile.TemporaryDirectory(prefix="hangar-rbuild-") as tmp:
            index, objects = os.path.join(tmp, "index"), os.path.join(tmp, "objects")
            if os.path.exists(paths[0]):
                shutil.copy2(paths[0], index)  # with its date: git looks again at what was written in the same second
            os.mkdir(objects)
            env = {**os.environ, "GIT_INDEX_FILE": index, "GIT_OBJECT_DIRECTORY": objects,
                   "GIT_ALTERNATE_OBJECT_DIRECTORIES": paths[1]}
            for args in (["add", "-A"], ["write-tree"]):
                r = subprocess.run(["git", "-C", top, *args], capture_output=True, env=env)
                if r.returncode != 0:
                    return None
            return r.stdout.decode().strip()
    except OSError:
        return None


PASSED = "passed.json"


def passed_read():
    """{worktree key: the commit whose `check` last exited 0 in that checkout} (STATE/passed.json)."""
    try:
        with open(os.path.join(STATE, PASSED), encoding="utf-8") as f:
            d = json.load(f)
        return d if isinstance(d, dict) else {}
    except (OSError, ValueError):
        return {}


def passed_record(top, sha):
    """A `check` of this checkout passed on `sha`: the next `check --affected` in it compares with that commit."""
    with Flock("passed.lock", "passed"):
        d = passed_read()
        d[worktree_key(top)] = sha
        os.makedirs(STATE, exist_ok=True)
        tmp = os.path.join(STATE, PASSED + f".{os.getpid()}")
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(d, f, indent=1)
        os.replace(tmp, os.path.join(STATE, PASSED))


def clean_head(top):
    """HEAD's sha when the worktree is exactly that commit (nothing modified, staged or untracked that git does not
    ignore), else None: only then does a passed check vouch for the commit itself."""
    rc, head = git_out(top, "rev-parse", "--verify", "--quiet", "HEAD^{commit}")
    rc2, status = git_out(top, "status", "--porcelain", "-z", "--untracked-files=all")
    return head.decode().strip() if rc == 0 and rc2 == 0 and not status.strip(b"\0") else None


def is_commit(top, ref):
    return git_out(top, "rev-parse", "--verify", "--quiet", ref + "^{commit}")[0] == 0


def merge_base(top, ref):
    rc, out = git_out(top, "merge-base", "HEAD", ref)
    return out.decode().strip() if rc == 0 and out.strip() else None


def choose_base(top, base=None):
    """-> (ref, why), ref None when there is nothing to compare with (why then says so). SystemExit(2) for an explicit
    base that is not a commit.
      1. `--base` / $HANGAR_RBUILD_BASE;
      2. HEAD is local main itself (the workspace's own checkout, or a clean one at a commit of main): the last commit
         whose `check` passed here, when it
         is still an ancestor of HEAD; origin/main otherwise (never main: it is HEAD);
      3. a branch built on local main, whose merge-base with main is newer than with origin/main: main;
      4. origin/main, else main."""
    explicit = base or os.environ.get("HANGAR_RBUILD_BASE")
    if explicit:
        if not is_commit(top, explicit):
            print(f"rbuild: --base {explicit}: not a commit here", file=sys.stderr)
            sys.exit(2)
        return explicit, "--base" if base else "$HANGAR_RBUILD_BASE"
    has_origin, has_main = is_commit(top, "origin/main"), is_commit(top, "main")
    rc, branch = git_out(top, "symbolic-ref", "--quiet", "--short", "HEAD")
    on_main = rc == 0 and branch.decode().strip() == "main"
    if not on_main and has_main:
        # A clean checkout at a commit of main (where Hangar checks what it just landed, main's tip or, once
        # other deliveries landed behind it, an older commit of main) is main itself too: compared with main it
        # would show no file, and an empty list runs the full check. A checkout with changes of its own to
        # tracked files is a branch on main, compared with main as below; untracked files (notes, a tool's
        # leftovers) do not make it one.
        within = git_out(top, "merge-base", "--is-ancestor", "HEAD", "main")
        dirty = git_out(top, "status", "--porcelain", "--untracked-files=no")
        on_main = within[0] == 0 and dirty[0] == 0 and not dirty[1].strip()
    if on_main:
        sha = passed_read().get(worktree_key(top))
        if isinstance(sha, str) and sha:
            if is_commit(top, sha) and git_out(top, "merge-base", "--is-ancestor", sha, "HEAD")[0] == 0:
                return sha, "the last commit whose check passed in this checkout"
            fallback = " (it is no ancestor of HEAD: history rewritten)" if is_commit(top, sha) else " (it is gone)"
            return ("origin/main", f"the last passed commit {sha[:8]} cannot be used{fallback}") if has_origin else \
                (None, f"the last passed commit {sha[:8]} cannot be used{fallback}, and there is no origin/main")
        if has_origin:
            return "origin/main", "no passed check recorded for this checkout yet"
        return None, "this is main itself, with no origin/main and no passed check recorded: nothing to compare with"
    if has_origin and has_main:
        mo, mm = merge_base(top, "origin/main"), merge_base(top, "main")
        if mo and mm and mo != mm and git_out(top, "merge-base", "--is-ancestor", mo, mm)[0] == 0:
            return "main", "the branch is built on local main, which is ahead of origin/main"
    if has_origin:
        return "origin/main", "the default"
    if has_main:
        return "main", "there is no origin/main"
    return None, "neither origin/main nor main exists here: nothing to compare with"


def earlier_texts(top, sha, files):
    """{path: its text at `sha`, None when it did not exist there} for Cargo.lock and every Cargo.toml in `files`: what
    vm/affected.py compares the lane's files with."""
    old = {}
    for f in files:
        if posixpath.basename(f) in ("Cargo.lock", "Cargo.toml"):
            rc, out = git_out(top, "show", f"{sha}:{f}")
            old[f] = out.decode("utf-8", "surrogateescape") if rc == 0 else None
    return old


def changed_files(top, base=None):
    """What `check --affected` judges: the files that differ from the merge-base of HEAD and the base, as the
    worktree is now: committed, staged, unstaged and untracked ones (git's ignored ones never), deletions and both
    sides of a rename included. The base (choose_base()): `--base`, else $HANGAR_RBUILD_BASE, else, in the workspace's own
    checkout (HEAD is main), the last commit whose check passed there, else, in a branch built on a local main that
    origin/main has not caught up with, main, else origin/main, else main. Nothing is fetched. A stale base only widens
    the list; a recorded commit that is no ancestor of HEAD is never used (never under-check).
    -> {"base", "why", "merge_base", "files", "old"}, `old` being the earlier text of Cargo.lock and each Cargo.toml in
    `files` (earlier_texts()); or {"base", "why", "error"} when there is nothing to compare with (the box then
    runs the full check). SystemExit(2) for a --base that is not a commit."""
    ref, why = choose_base(top, base)
    if ref is None:
        return {"base": "origin/main", "why": why, "error": why}
    sha = merge_base(top, ref)
    if sha is None:
        return {"base": ref, "why": why, "error": f"HEAD and {ref} have no merge-base"}
    rc1, tracked = git_out(top, "diff", "--name-only", "-z", "--no-renames", sha)
    rc2, untracked = git_out(top, "ls-files", "-z", "-o", "--exclude-standard")
    if rc1 != 0 or rc2 != 0:
        return {"base": ref, "why": why, "merge_base": sha, "error": "git could not list the changed files"}
    files = sorted({x.decode("utf-8", "surrogateescape") for x in (tracked + b"\0" + untracked).split(b"\0") if x})
    return {"base": ref, "why": why, "merge_base": sha, "files": files, "old": earlier_texts(top, sha, files)}


def remote_run(kind, steps, keep_going=False, retry=True, changed=None, stay=False, alone=False):
    """stay: waits for a lane of this machine as long as it takes, rather than going to another one of the pool. A run that
    makes programs always does, unless its caller follows it with HANGAR_RBUILD_WHERE: the caller would else fetch them from
    this machine, and could get an older program left in the lane of the same number.
    changed: changed_files()'s answer for `check --affected` (the box then picks the steps), None for the full check.
    alone: each step is a target Hangar asked for (check_only)."""
    top = toplevel()
    note_where()  # an earlier run's place is not this one's
    UnderWay.journal_the_killed()
    files, skipped = file_list(top)
    key = worktree_key(top)
    head = clean_head(top) if kind == "check" else None  # what a passing check vouches for, when the tree is exactly it
    tree = content_tree(top)
    t0 = time.time()
    m = ensure_instance("busy")
    vm_s = time.time() - t0
    color = os.environ.get("CARGO_TERM_COLOR") or ("always" if sys.stdout.isatty() else "never")
    here, tried = pool_place(), tried_machines()
    patience = None if stay else patience_for(steps, here, tried)
    payload = base64.b64encode(json.dumps({"key": key, "worktree": top, "lanes": LANES, "patience": patience, "steps": steps, "color": color,
                                           "keep_going": keep_going, "kind": kind, "min_free_gb": MIN_FREE_GB,
                                           "min_free_pct": MIN_FREE_PCT, "incremental": INCREMENTAL, "threads": THREADS, "as_built": AS_BUILT,
                                           "affected": changed is not None, "watch_stdin": True}).encode()).decode()
    proc = subprocess.Popen(["ssh", *ssh_opts(m), f"root@{m['host']}", box_script(f"run {payload}")],
                            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    red = RedTargets(steps)
    listening = threading.Thread(target=red.pass_on, args=(proc.stderr,), daemon=True)
    listening.start()
    lane = exit_info = plan = under_way = None
    sync, space = {}, {}
    retired = full = False
    out = sys.stdout.buffer
    try:
        for raw in proc.stdout:
            k = raw.find(b"@@HB-")
            if k < 0:
                out.write(raw)
                out.flush()
                continue
            if k > 0:
                out.write(raw[:k] + b"\n")
            tag, _, data = raw[k + 5:].decode("utf-8", "replace").strip().partition(" ")
            if tag == "RETIRED":
                retired = True
            elif tag == "FULL":
                full = True
            elif tag == "DISK":
                space = json.loads(data)
                if space.get("pruned"):
                    say(f"box disk short ({gb1(space['free'])} free, {gb1(space['need'])} kept before a run): pruned "
                        f"{pruned_text(space['pruned'])}; {gb1(space['free_after'])} free now")
                    jlog("prune", id=m["id"], reason="disk guard", worktree=top, free=space["free"], free_after=space["free_after"],
                         need=space["need"], total=space["total"], items=space["pruned"], busy=space.get("busy", []), ok=space["ok"])
            elif tag == "LANE":
                lane = json.loads(data)
                if kind == "cargo" and lane["wait_s"] > 1:  # it waited, minutes at times: what goes is the worktree as it is now
                    files, skipped = file_list(top)
                    tree = content_tree(top)
                t1 = time.time()
                with tempfile.NamedTemporaryFile(prefix="files-", dir=STATE, delete=False) as lst:
                    lst.write("\0".join(files).encode("utf-8", "surrogateescape"))
                try:
                    rsync(m, [lst.name, f"root@{m['host']}:{lane['list']}"], "file list")
                    sent, _ = rsync(m, ["-lpc", "--from0", f"--files-from={lst.name}", "--mkpath", "--compress", "--compress-choice=zstd",
                                        top + "/", f"root@{m['host']}:{lane['src']}/"], "sources")
                except Unavailable:
                    proc.stdin.close()
                    raise
                finally:
                    os.unlink(lst.name)
                sync = {"sync_s": round(time.time() - t1, 1), "sent": sent}
                say(f"lane {lane['lane']}: {len(files)} files compared, {gb(sent)} sent in {sync['sync_s']} s"
                    + (f" (waited {lane['wait_s']} s for a lane)" if lane["wait_s"] > 1 else "")
                    + (f"; {len(skipped)} untracked left on the PC" if skipped else ""))
                under_way = UnderWay(id=m["id"], kind=kind, worktree=top, lane=lane["lane"], wait_s=lane["wait_s"], **sync,
                                     argv=steps[0]["argv"] if kind == "cargo" else None)
                proc.stdin.write(b"go\n")
                if changed is not None:
                    proc.stdin.write(json.dumps(changed).encode("utf-8", "surrogateescape") + b"\n")
                # Left open: its end, when this call is killed, stops the run on the box ("watch_stdin").
                proc.stdin.flush()
            elif tag == "PLAN":
                plan = json.loads(data)
            elif tag == "EXIT":
                exit_info = json.loads(data)
        proc.wait()
        listening.join(5)
    except KeyboardInterrupt:
        with contextlib.suppress(OSError):
            proc.stdin.close()
        with contextlib.suppress(subprocess.TimeoutExpired):
            proc.wait(15)  # the box ends once nothing of the run is left
        proc.terminate()
        jlog("build", id=m["id"], kind=kind, worktree=top, lane=(lane or {}).get("lane"), total_s=round(time.time() - t0, 1), stopped=True,
             argv=steps[0]["argv"] if kind == "cargo" else None)
        say("interrupted: the run is stopped on the box")
        return 130
    except Unavailable:
        proc.terminate()
        raise
    finally:
        if under_way:
            under_way.over()
    total = time.time() - t0
    if retired and retry:
        with Flock("instance.lock", "instance"):
            destroy(m, "its watchdog stopped the build service")
        return remote_run(kind, steps, keep_going, retry=False, changed=changed, alone=alone)
    if full:
        go_elsewhere(here)
        return remote_run(kind, steps, keep_going, retry, changed, stay=True, alone=alone)
    if space and not space.get("ok"):
        set_label(m["id"], "busy" if space.get("busy") else "idle")
        jlog("build", id=m["id"], kind=kind, worktree=top, lane=space.get("lane"), code=UNAVAILABLE, total_s=round(total, 1), disk_short=True,
             free_gb=round(space["free_after"] / 1e9, 1), argv=steps[0]["argv"] if kind == "cargo" else None)
        spawn("reap", "--watch")
        busy = space.get("busy") or []
        raise Unavailable(f"the build machine's disk is short: {gb1(space['free_after'])} free of {gb1(space['total'])}, and a run starts with "
                          f"{gb1(space['need'])} free (HANGAR_RBUILD_MIN_FREE, HANGAR_RBUILD_MIN_FREE_PCT)"
                          + (f"; pruned {pruned_text(space['pruned'])} first" if space.get("pruned") else "")
                          + (f"; lane{'s' if len(busy) > 1 else ''} {', '.join(map(str, busy))} busy, left alone: run it again "
                             f"when {'they finish' if len(busy) > 1 else 'it finishes'}" if busy else "; nothing left to prune")
                          + " (`rbuild status` shows what holds the disk; `rbuild stop` gives a new machine)")
    if exit_info is None:
        jlog("build", id=m["id"], kind=kind, worktree=top, code=UNAVAILABLE, total_s=round(total, 1), lost=True)
        raise Unavailable(f"connection to the build machine lost (ssh exit {proc.returncode}); the instance may have been reclaimed")
    set_label(m["id"], "busy" if exit_info.get("busy") else "idle")
    code = exit_info["code"]
    if exit_info.get("disk_full"):
        code = UNAVAILABLE
    traffic = sync.get("sent", 0) / 1e9 * m["down_cost"]
    jlog("build", id=m["id"], kind=kind, worktree=top, lane=exit_info["lane"], code=code, vm_s=round(vm_s, 1),
         wait_s=(lane or {}).get("wait_s"), sync_s=sync.get("sync_s"), prep_s=exit_info.get("prep_s"), total_s=round(total, 1),
         steps=exit_info["steps"], tree=tree, sent=sync.get("sent", 0), traffic_usd=round(traffic, 6),
         argv=steps[0]["argv"] if kind == "cargo" else None, incremental=INCREMENTAL or None, plan=plan,
         free_gb=round(space["free_after"] / 1e9, 1) if space else None,
         free_end_gb=round(exit_info["free"] / 1e9, 1) if exit_info.get("free") is not None else None,
         free_least_gb=round(exit_info["least_free"] / 1e9, 1) if exit_info.get("least_free") is not None else None,
         **({"disk_full": True, "cargo_code": exit_info["code"]} if code != exit_info["code"] else {}))
    summary = ", ".join(f"{s['name']} {'ok' if s['code'] == 0 else 'FAILED'} {s['s']:.0f} s" for s in exit_info["steps"])
    say(f"{kind} {'ok' if exit_info['code'] == 0 else 'failed (exit ' + str(exit_info['code']) + ')'} in {total:.0f} s on instance {m['id']} "
        f"(machine {vm_s:.0f} s, sync {sync.get('sync_s', 0):.0f} s, lane prep {exit_info.get('prep_s', 0):.0f} s): {summary}")
    note_where(machine=here, lane=exit_info["lane"], code=code)
    if code != exit_info["code"]:
        say(f"the box's disk filled up during this run ({gb1(exit_info.get('least_free', exit_info['free']))} left at the lowest): cargo's failure says nothing about the code. "
            "Exit 75; run it again, the next run prunes idle lanes first")
    if plan:
        say(plan_text(plan, changed))
    report_flaky(top, exit_info["steps"])
    if head and code == 0 and clean_head(top) == head:
        passed_record(top, head)
    # the mirror takes its dependencies from a lane that tested the whole workspace, not from a partial run's
    if kind == "check" and exit_info.get("tested", any(s["name"] == "test" for s in exit_info["steps"])):
        if seed_stale(exit_info.get("seed_key"), exit_info.get("rustc")):
            say("the seed mirror is out of date: refreshing it in the background (~/.local/state/hangar-rbuild/background.log)")
            spawn("seed", "pull", "--id", str(m["id"]), "--lane", str(exit_info["lane"]))
    spawn("reap", "--watch")
    if code not in (0, UNAVAILABLE) and kind in CHECK_KINDS:
        tell_hangar(red.named(alone))
    return code


# What a check may tell Hangar of its failure, in lines Hangar reads (docs/native/CHECKS.md, "What a check can tell Hangar";
# crates/hangar-core/src/delivery/red.rs reads them), and the variable Hangar asks for some targets alone with.
SAYS = "hangar-check: "
CHECK_ONLY = "HANGAR_CHECK_ONLY"
CHECK_KINDS = ("check", "check part")
BOX_SAYS = "[rbuild-box] "
TWICE = "failed twice, alone too: "  # vm/flaky.py's words


class RedTargets:
    """What the box says on stderr, passed on as it comes, and the targets it says failed twice (vm/flaky.py): in which
    step, and which."""

    def __init__(self, steps):
        self.steps = [(s["name"], f"{s['name']}: {s['argv'][0]} ") for s in steps]
        self.step = None
        self.found = []

    def pass_on(self, stream):
        for raw in iter(stream.readline, b""):
            with contextlib.suppress(OSError, ValueError):
                sys.stderr.buffer.write(raw)
                sys.stderr.buffer.flush()
            self.read(raw.decode("utf-8", "replace").rstrip("\r\n"))

    def read(self, line):
        if not line.startswith(BOX_SAYS):
            return
        said = line[len(BOX_SAYS):]
        if said.startswith(TWICE):
            self.found += [(self.step, target.strip()) for target in said[len(TWICE):].split(", ") if target.strip()]
            return
        self.step = next((name for name, start in self.steps if said.startswith(start)), self.step)

    def named(self, alone=False):
        """As Hangar gives them back. A target of the workspace's tests is cargo's own words; one of another step has its
        name before it, since it is built otherwise there. alone: they were asked for, and each is a step."""
        if alone:
            return list(dict.fromkeys(step for step, _ in self.found if step))
        return list(dict.fromkeys(target if step == "test" else f"{step}: {target}" for step, target in self.found))


def tell_hangar(targets):
    if targets:
        for target in targets:
            print(f"{SAYS}failed twice: {target}", file=sys.stderr)
        print(f"{SAYS}takes {CHECK_ONLY}", file=sys.stderr, flush=True)


def flaky_helper():
    """vm/flaky.py of this worktree, or None once it is gone."""
    import importlib.util
    path = os.path.join(VM_DIR, "flaky.py")
    if not os.path.isfile(path):
        return None
    spec = importlib.util.spec_from_file_location("hangar_rbuild_flaky", path)
    helper, keep = importlib.util.module_from_spec(spec), sys.dont_write_bytecode
    sys.dont_write_bytecode = True  # a __pycache__ in vm/ would be shipped to the box
    try:
        spec.loader.exec_module(helper)
    except FileNotFoundError:
        return None  # The worktree can disappear after isfile().
    finally:
        sys.dont_write_bytecode = keep
    return helper


def report_flaky(top, steps):
    """The targets that failed under the check's load and passed alone (vm/flaky.py says so on the box): named again here,
    last in the run's lines, and appended to flaky.jsonl when the helper is still available."""
    found = [(f["target"], f["tests"]) for s in steps for f in s.get("flaky") or []]
    if not found:
        return
    flaky = flaky_helper()
    if flaky is not None:
        try:
            flaky.log_flaky(os.path.join(STATE, "flaky.jsonl"), top, steps)
        except OSError as e:
            say(f"flaky.jsonl: {e}")
    for target, tests in found:
        if flaky is not None:
            say(flaky.flaky_line(target, tests))
        else:
            names = ", ".join(tests) if tests else "(the tests that failed were not listed)"
            say(f"flaky under load: {target} — {names}")


def base_text(changed):
    """What the files were compared with, and why: the end of the « affected: » line."""
    if not changed or not changed.get("why"):
        return ""
    return f"; compared with {changed['base']} ({changed['why']})"


def plan_text(plan, changed=None):
    return plan_line(plan) + base_text(changed)


def plan_line(plan):
    if plan["mode"] == "affected":
        if not plan["packages"]:
            return f"affected: no crate is affected ({plan['why']})"
        return f"affected: {len(plan['packages'])} of {plan['total']} crates checked ({', '.join(plan['packages'])})"
    if plan["mode"] == "fmt":
        return f"affected: no crate is affected ({plan['why']}): formatting checked alone"
    return f"affected: the full check ran ({plan['why']})"


# ------------------------------------------------------------------------------------------------ reaping
def reap_reason(inst, grace_min=0.0):
    """Why this instance should go now, or None."""
    lab = parse_label(inst.get("label"))
    st = inst.get("actual_status")
    epoch = lab["epoch"] if lab else (inst.get("start_date") or time.time())
    age = (time.time() - epoch) / 60
    if st in ("exited", "offline", "stopped") or inst.get("intended_status") == "stopped":
        return f"{st or inst.get('intended_status')}: never kept stopped"
    if lab is None or lab["state"] == "boot":
        return f"creation started {age:.0f} min ago and never finished" if age >= 45 else None
    if lab["state"] == "idle" and age >= IDLE_MIN + grace_min:
        return f"unused for {age:.0f} min"
    if lab["state"] == "busy" and age >= BUSY_MAX_MIN:
        return f"marked busy {age:.0f} min ago: a lost run"
    return None


def reap(grace_min=0.0, refresh_seed=True, quiet=False, lock=True):
    """Destroys this tool's instances (every label of the family, trial ones included) unused for IDLE_MIN (+ grace) minutes, stopped or broken ones, and those whose
    "busy" label is too old to be a live run. Never touches another label (aps5's "aps5 …") or an unlabelled one.
    The mirror is refreshed first, outside the lock that calls take: a call that comes meanwhile refreshes the label,
    and the instance, looked at again under the lock, is then kept."""
    kept = []
    for inst in family():
        reason = reap_reason(inst, grace_min)
        if not reason:
            kept.append(inst)
            if not quiet:
                lab = parse_label(inst.get("label")) or {}
                say(f"instance {inst['id']} kept: {lab.get('state', '?')} since "
                    f"{time.strftime('%H:%M', time.localtime(lab.get('epoch', 0)))} ({inst.get('actual_status')})")
            continue
        if refresh_seed and inst.get("actual_status") == "running":
            try_refresh_seed(machine(inst))
        with (Flock("instance.lock", "a call starting the machine") if lock else _NoLock()):
            now = next((i for i in family() if i["id"] == inst["id"]), None)
            reason = reap_reason(now, grace_min) if now else None
            if reason:
                destroy(now, reason)
            elif now:
                kept.append(now)
    return kept


class _NoLock:
    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


def try_refresh_seed(m):
    """Before a box goes: the mirror takes the dependencies of the lane that last ran the whole check, if they are
    not the ones it already has."""
    try:
        lanes = hello(m).get("lanes") or {}
        checked = sorted((v.get("used", 0), int(k), v) for k, v in lanes.items() if v.get("kind") == "check" and v.get("tested"))
        if not checked:
            return
        _, lane, meta = checked[-1]
        if seed_stale(meta.get("seed_key"), meta.get("rustc")):
            seed_pull(m, lane)
    except (Unavailable, ValueError) as e:
        say(f"seed not refreshed before destroying: {e}")


def reap_watch():
    """Background reaper on the PC: wakes when the instance's hour is up, refreshes the mirror, destroys it."""
    with Flock("reaper.lock", "reaper", blocking=False) as held:
        if held is None:
            return 0
        while True:
            try:
                kept = reap(quiet=True)
            except Unavailable as e:
                say(f"reaper: {e}")
                kept = [None]
            if not kept:
                return 0
            nxt = 300.0
            for inst in kept:
                lab = parse_label((inst or {}).get("label"))
                if lab and lab["state"] == "idle":
                    nxt = min(nxt, max(30.0, lab["epoch"] + IDLE_MIN * 60 - time.time() + 5))
            time.sleep(nxt)


# ------------------------------------------------------------------------------------------------ commands
def cmd_status():
    live = family()
    reconcile(live)
    usd, hours, traffic = spend_today()
    if not live:
        print("build machine: none (the next rcargo or check rents one)")
    for inst in live:
        lab = parse_label(inst.get("label"))
        m = machine(inst)
        up = (time.time() - (inst.get("start_date") or time.time())) / 60
        when = ""
        if lab and lab["state"] == "idle":
            left = IDLE_MIN - (time.time() - lab["epoch"]) / 60
            when = f", idle for {(time.time() - lab['epoch']) / 60:.0f} min: destroyed in {max(0, left):.0f} min"
        elif lab:
            when = f", {lab['state']} since {time.strftime('%H:%M', time.localtime(lab['epoch']))}"
        print(f"build machine: instance {inst['id']} {inst.get('actual_status')} for {up:.0f} min{when}")
        print(f"  {inst.get('geolocation')}, {(inst.get('cpu_name') or '').strip()}, {inst.get('cpu_cores_effective', 0):.0f} threads, "
              f"{inst.get('cpu_ram', 0) / 1024:.0f} GB, disk {inst.get('disk_space', 0):.0f} GB, {m['dph']:.3f} $/h, "
              f"traffic {m['down_cost']:.4f}/{m['up_cost']:.4f} $/GB down/up, ssh root@{m['host']} -p {m['port']}")
        if inst.get("actual_status") == "running" and m["port"]:
            print_box_disk(m)
    print(f"today: {usd:.2f} $ ({hours:.1f} h of build machine, traffic {traffic:.3f} $), guard {GUARD:.2f} $ (HANGAR_RBUILD_GUARD)")
    info = seed_info()
    if info:
        print(f"seed mirror: {SEED}, {gb(info.get('bytes', 0))}, key {info.get('key')}, "
              f"{info.get('rustc', '').splitlines()[0] if info.get('rustc') else '?'}, pulled {time.strftime('%Y-%m-%d %H:%M', time.localtime(info.get('pulled', 0)))}")
    else:
        print(f"seed mirror: none yet ({SEED})")
    builds = [e for e in jread() if e["event"] == "build"][-5:]
    for b in builds:
        steps = " ".join(f"{s['name']}={s['s']:.0f}s" for s in b.get("steps") or [])
        free = f", {b['free_gb']:.0f}→{b['free_end_gb']:.0f} GB free" if b.get("free_gb") is not None and b.get("free_end_gb") is not None else ""
        how = "stopped" if b.get("stopped") else f"exit {b.get('code')} in {b.get('total_s')} s"
        print(f"  {b['time']} {b.get('kind')} {how}, lane {b.get('lane')}{free}, "
              f"{os.path.basename(b.get('worktree', ''))} {steps}" + (" (disk short: refused)" if b.get("disk_short") else "")
              + (f" [affected: {b['plan']['mode']}]" if b.get("plan") else ""))
    prunes = [e for e in jread() if e["event"] == "prune"][-5:]
    refusals = [e for e in jread() if e["event"] == "refused"][-3:]
    if refusals:
        print("refused, exit 75 (the last ones):")
    for r in refusals:
        print(f"  {r['time']} {r.get('cmd')}, {os.path.basename(r.get('worktree', ''))}: {r.get('reason')}")
    if prunes:
        print("pruned on the box (the last ones):")
    for p in prunes:
        print(f"  {p['time']} instance {p.get('id')}: {pruned_text(p.get('items') or [])} ({p.get('reason')}), "
              f"{gb1(p.get('free_after'))} free after" + ("" if p.get("ok", True) else ", still short: run refused"))
    return 0


def print_box_disk(m):
    """The box's free disk, what the guard keeps free before a run, and what each lane and seed holds."""
    r = ssh(m, box_script("disk"), timeout=60)
    d = remote_tagged(r.stdout, "DISK") if r.returncode == 0 else None
    if d is None:
        print(f"  disk: not read ({(r.stderr or r.stdout).strip()[-160:] or 'no answer'})")
        return
    need = max(MIN_FREE_GB * 1e9, d["total"] * MIN_FREE_PCT / 100)
    print(f"  disk: {gb1(d['free'])} free of {gb1(d['total'])}; a run first prunes idle lanes to keep {gb1(need)} free "
          f"(HANGAR_RBUILD_MIN_FREE, HANGAR_RBUILD_MIN_FREE_PCT)")
    lanes = []
    for i, ln in sorted(d.get("lanes", {}).items(), key=lambda kv: int(kv[0])):
        used = time.strftime("%H:%M", time.localtime(ln["used"])) if ln.get("used") else "never"
        lanes.append(f"{i}: {gb1(ln['bytes'])} ({gb1(ln['light'])} of it incremental and examples), "
                     + ("busy" if ln.get("busy") else f"idle, last used {used}"))
    print("  lanes " + ("; ".join(lanes) if lanes else "none yet"))
    print(f"  seed {gb1(d.get('seed'))}, seed-out {gb1(d.get('seed_out'))}" + (" (not pulled yet, or abandoned)" if d.get("seed_out") else "")
          + f", cargo registry {gb1(d.get('registry'))}")


def machine_env(k):
    """The environment of a call that uses the pool's machine `k`, whatever its worktree."""
    suffix = f"-{k}" if k else ""
    state = os.environ.get("XDG_STATE_HOME") or os.path.expanduser("~/.local/state")
    return {**os.environ, "HANGAR_RBUILD_STATE": os.path.join(state, "hangar-rbuild" + suffix), "HANGAR_RBUILD_LABEL": "hangar-rbuild" + suffix,
            "HANGAR_RBUILD_PICKED": str(k)}


def pool_place():
    """The pool's machine this call runs on: its worktree's, or the one machine_env() gave it. None for one named by hand."""
    picked = os.environ.get("HANGAR_RBUILD_PICKED", "")
    return POOL_INDEX if pooled() else int(picked) if POOL > 1 and picked.isdigit() else None


def tried_machines():
    """The machines of the pool this run found full, its first one first (set by go_elsewhere alone)."""
    return [int(k) for k in os.environ.get("HANGAR_RBUILD_TRIED", "").split(",") if k.isdigit()]


def fetched(argv):
    """Whether this cargo command makes programs, which its caller then fetches with `rbuild ssh`."""
    words = argv[:argv.index("--")] if "--" in argv else argv
    return bool({"build", "b", "rustc", "install", "xwin", "bundle", "--no-run"} & set(words))


def patience_for(steps, here, tried):
    """How long a run waits for a lane of machine `here` before it goes to another: a moment on its own, not at all on the
    next ones, as long as it takes (None) back on a full one, on a machine named by hand, for programs its caller would then
    fetch from the wrong machine, or for another tool that uses this one (scripts/release): moving starts this command again."""
    if os.path.realpath(sys.argv[0]) != os.path.realpath(__file__):
        return None
    followed = os.environ.get("HANGAR_RBUILD_WHERE") or not any(fetched(s.get("argv", [])) for s in steps)
    return None if not followed or here is None or here in tried else 0 if tried else ELSEWHERE_S


def note_where(**what):
    """Tells HANGAR_RBUILD_WHERE's file which machine and lane this run used, for the `rbuild ssh` that fetches from it."""
    path = os.environ.get("HANGAR_RBUILD_WHERE")
    if path:
        with open(path, "w", encoding="utf-8") as f:
            json.dump(what, f)


def go_elsewhere(here):
    """Every lane of machine `here` is busy: this run starts again on another machine of the pool that is up and has not
    been tried, else on its first one, where it then waits as long as it takes. Returns only when there is no other."""
    tried = tried_machines()
    k = other_machine(family(), here, tried)
    if k is None and not tried:
        return
    tried += [here] if here not in tried else []
    say(f"machine {here} is full: " + (f"machine {k} takes this run" if k is not None else f"so are the others, back to machine {tried[0]}"))
    k = tried[0] if k is None else k
    env = {**os.environ, "HANGAR_RBUILD_POOL_INDEX": str(k)} if pooled() else machine_env(k)
    sys.stdout.flush()
    sys.stderr.flush()
    os.execve(sys.executable, [sys.executable, "-I", os.path.abspath(__file__), *sys.argv[1:]],
              {**env, "HANGAR_RBUILD_TRIED": ",".join(map(str, tried))})


def other_machine(live, here=None, tried=()):
    """Another machine of the pool than `here` (this worktree's own when not given) that is up, idle rather than busy:
    what takes a check's second part, or a run that found its machine full. None when there is none: none is rented for
    that."""
    here = POOL_INDEX if here is None else here
    states = {}
    for inst in live:
        label = (inst.get("label") or "").strip()
        if inst.get("actual_status") == "running" and parse_label(label):
            states[label.split(" ")[0]] = parse_label(label)["state"]
    others = [k for k in ((here + d) % POOL for d in range(1, POOL)) if k not in tried and has_room(k)]
    for state in ("idle", "busy"):
        for k in others:
            if states.get("hangar-rbuild" + (f"-{k}" if k else "")) == state:
                return k
    return None


def start_part(name, k, plan_file, keep_going, output):
    """One part of a check on machine `k`: a call of its own, so that it can be stopped alone."""
    argv = [sys.executable, "-B", os.path.abspath(__file__), "check-part", name, plan_file] + (["--keep-going"] if keep_going else [])
    return subprocess.Popen(argv, env=machine_env(k), stdin=subprocess.DEVNULL, stdout=output, stderr=output and subprocess.STDOUT)


def stop_part(proc):
    """SIGTERM, which check-part takes as remote_run takes Ctrl-C: the run is stopped on its machine too."""
    if proc.poll() is None:
        proc.terminate()
        try:
            proc.wait(30)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()


def check_in_parts(second, keep_going, changed):
    """A check's two parts at the same time: the first here, the tests on machine `second`. Their output is not mixed: the
    tests' is kept aside and printed once the first part is over, so what failed is what is read last. The first part to
    fail stops the other (not with --keep-going). A machine that cannot be had (its budget guard, its disk, its connection)
    gives its part to the other one, once: a check ends with 75 only when neither takes it."""
    top, t0 = toplevel(), time.time()
    head = clean_head(top)
    first_name, tests_name = CHECK_PARTS
    say(f"the check runs in two parts at the same time: {first_name} on machine {POOL_INDEX}, {tests_name} on machine {second}")
    note_tests_on(top, second)
    refused = set()  # the machines that could not be had
    cut = None  # the part this call stopped because the other had failed: its exit code and its output say nothing
    with tempfile.TemporaryDirectory(prefix="hangar-rbuild-") as tmp:
        plan_file = os.path.join(tmp, "changed.json")
        with open(plan_file, "w", encoding="utf-8") as f:
            json.dump(changed, f)
        with open(os.path.join(tmp, "tests.log"), "w+b") as aside:
            first = start_part(first_name, POOL_INDEX, plan_file, keep_going, None)
            tests = start_part(tests_name, second, plan_file, keep_going, aside)
            try:
                while True:
                    codes = first.poll(), tests.poll()
                    if codes[0] == UNAVAILABLE and not refused:
                        refused.add(POOL_INDEX)
                        say(f"machine {POOL_INDEX} could not take the {first_name}: they run on machine {second}")
                        first = start_part(first_name, second, plan_file, keep_going, None)
                    elif codes[1] == UNAVAILABLE and not refused:
                        refused.add(second)
                        say(f"machine {second} could not take the {tests_name}: they run on machine {POOL_INDEX}")
                        aside.seek(0)
                        aside.truncate()
                        tests = start_part(tests_name, POOL_INDEX, plan_file, keep_going, aside)
                    elif None not in codes:
                        break
                    elif not keep_going and any(codes):
                        cut = first if codes[0] is None else tests
                        stop_part(cut)
                    else:
                        time.sleep(0.5)
            except KeyboardInterrupt:
                stop_part(first)
                stop_part(tests)
                return 130
            if cut is not tests:
                aside.seek(0)
                sys.stdout.flush()
                shutil.copyfileobj(aside, sys.stdout.buffer)
                sys.stdout.buffer.flush()
    code = next((p.returncode for p in (first, tests) if p is not cut and p.returncode), 0)
    if head and code == 0 and clean_head(top) == head:
        passed_record(top, head)
    say(f"check {'ok' if code == 0 else f'failed (exit {code})'} in {time.time() - t0:.0f} s, in two parts")
    return code


def cmd_check_part(args):
    """check-part <part> <changed.json> [--keep-going]: what check_in_parts starts; never asked for by hand."""
    name, plan_file = args[:2]
    with open(plan_file, encoding="utf-8") as f:
        changed = json.load(f)
    # Not "check": half a check vouches for no commit, and its lane has not built what a seed is taken from.
    signal.signal(signal.SIGTERM, signal.default_int_handler)
    try:
        return remote_run("check part", CHECK_PARTS[name], keep_going="--keep-going" in args, changed=changed)
    except KeyboardInterrupt:  # stopped before its run began (remote_run ends a run by itself)
        return 130


TESTS_ON = "tests-on.json"


def note_tests_on(top, k):
    """This worktree's tests are built on machine `k`: what is red among them runs alone there, in a lane that has them."""
    with contextlib.suppress(OSError):
        os.makedirs(STATE, exist_ok=True)
        path = os.path.join(STATE, TESTS_ON)
        noted = {}
        with contextlib.suppress(OSError, ValueError), open(path, encoding="utf-8") as f:
            noted = json.load(f)
        noted = {**(noted if isinstance(noted, dict) else {}), worktree_key(top): k}
        tmp = f"{path}.{os.getpid()}"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(noted, f)
        os.replace(tmp, path)


def tests_on(top, live):
    """The other machine this worktree's tests ran on last, while it is up; None for this one."""
    try:
        with open(os.path.join(STATE, TESTS_ON), encoding="utf-8") as f:
            k = json.load(f).get(worktree_key(top))
    except (OSError, ValueError, AttributeError):
        return None
    label = "hangar-rbuild" + (f"-{k}" if k else "")
    up = any(i.get("actual_status") == "running" and (i.get("label") or "").split(" ")[0] == label for i in live)
    return k if isinstance(k, int) and k != POOL_INDEX and k < POOL and up and has_room(k) else None


TARGET_WORD = re.compile(r"^[A-Za-z0-9_][A-Za-z0-9_.:@/+-]*$")


def alone_step(asked):
    """The step that runs one target tell_hangar named, alone; None for what is no such target. Its words are checked one by
    one: they come back from a check's output, which the code under test writes too."""
    name, _, target = asked.rpartition(": ")
    step = next((s for s in CHECK_STEPS if s["name"] == (name or "test") and s["argv"][:2] == ["cargo", "test"]), None)
    words, at = target.split(), 0
    while at < len(words):
        if words[at] in ("--lib", "--doc"):
            at += 1
        elif words[at] in ("-p", "--bin", "--test", "--example", "--bench") and TARGET_WORD.match((words + [""])[at + 1]):
            at += 2
        else:
            return None
    flaky = flaky_helper()
    if not words or step is None or flaky is None:
        return None
    return {"name": asked, "argv": flaky.rerun_argv(step["argv"], target), **({"unset": step["unset"]} if "unset" in step else {})}


def check_only(asked):
    """`check` with HANGAR_CHECK_ONLY: these targets alone, whatever changed. No check: it vouches for no commit
    (passed_record), and Hangar takes it for what it is."""
    steps = [alone_step(target) for target in asked]
    if None in steps:
        say(f"{CHECK_ONLY}: {asked[steps.index(None)]!r} is no target this check named")
        return 2
    say(f"what was red alone, and nothing else: {', '.join(asked)}")
    k = tests_on(toplevel(), family()) if pooled() and all(": " not in target for target in asked) else None
    if k is not None:
        sys.stdout.flush()
        sys.stderr.flush()
        code = subprocess.call([sys.executable, "-B", os.path.abspath(__file__), "check"], env=machine_env(k))
        if code != UNAVAILABLE:
            return code
        say(f"machine {k} could not take them: they run on machine {POOL_INDEX}")
    # As a part of a check is: built with the same flags in the same lane, it compiles nothing twice.
    return remote_run("check part", steps, keep_going=True, alone=True)


def cmd_check(args):
    asked = [line.strip() for line in os.environ.get(CHECK_ONLY, "").splitlines() if line.strip()]
    if asked:
        return check_only(asked)
    keep_going = affected = bad = False
    base = None
    it = iter(args)
    for a in it:
        if a == "--keep-going":
            keep_going = True
        elif a == "--affected":
            affected = True
        elif a == "--base":
            base = next(it, "")
        elif a.startswith("--base="):
            base = a[len("--base="):]
        else:
            bad = True
    if bad or (base is not None and not (base and affected)):
        print("usage: scripts/remote/rbuild check [--keep-going] [--affected [--base REF]]", file=sys.stderr)
        return 2
    changed = changed_files(toplevel(), base) if affected else None
    if changed and "files" in changed:
        say(f"{len(changed['files'])} file(s) differ from {changed['base']} (merge-base {changed['merge_base'][:8]}; "
            f"{changed['why']}): the box maps them to crates")
    second = other_machine(family()) if pooled() else None
    if second is not None:
        return check_in_parts(second, keep_going, changed)
    return remote_run("check", CHECK_STEPS, keep_going=keep_going, changed=changed)


def main(argv):
    if not argv or argv[0] in ("-h", "--help", "help"):
        print(__doc__)
        return 0
    cmd, rest = argv[0], argv[1:]
    try:
        if cmd in ("cargo", "check"):
            move_to_room(argv)
        if cmd == "cargo":
            if not rest:
                print("usage: scripts/remote/rcargo <cargo arguments…>", file=sys.stderr)
                return 2
            step = {"name": "cargo " + rest[0], "argv": ["cargo", *rest]}
            outside = outside_crate(rest)
            if outside:
                step["env"] = {"CARGO_TARGET_DIR": f"../target/outside/{outside}"}
                say(f"{outside} is outside the workspace: built in the lane's target/outside/{outside}")
            return remote_run("cargo", [step])
        if cmd == "check":
            return cmd_check(rest)
        if cmd == "check-part":
            return cmd_check_part(rest)
        if cmd == "status":
            return cmd_status()
        if cmd == "up":
            ensure_instance("idle")
            spawn("reap", "--watch")
            return cmd_status()
        if cmd == "ssh":
            m = ensure_instance("idle")
            spawn("reap", "--watch")
            os.execvp("ssh", ["ssh", *ssh_opts(m), "-t", f"root@{m['host']}", *rest])
        if cmd == "stop":
            with Flock("instance.lock", "instance"):
                live = ours()
                for inst in live:
                    if inst.get("actual_status") == "running" and "--no-seed" not in rest:
                        try_refresh_seed(machine(inst))
                    destroy(inst, "rbuild stop")
                if not live:
                    say("no build machine to stop")
            return 0
        if cmd == "offers":
            for o in search_offers()[:12]:
                print(f"{o['_score'] * 1000:6.2f}  {offer_text(o)}")
            return 0
        if cmd == "reap":
            if "--watch" in rest:
                return reap_watch()
            if "--github" in rest:  # .github/workflows/rbuild-reaper.yml: no seed refresh, 10 min more for the PC's own
                kept = reap(grace_min=10, refresh_seed=False, lock=False)
                print(f"kept {len(kept)} hangar-rbuild instance(s)")
                return 0
            reap()
            return 0
        if cmd == "seed":
            if rest[:1] == ["pull"]:
                iid = int(rest[rest.index("--id") + 1]) if "--id" in rest else None
                lane = int(rest[rest.index("--lane") + 1]) if "--lane" in rest else 0
                live = [i for i in ours() if i.get("actual_status") == "running" and (iid is None or i["id"] == iid)]
                if not live:
                    say("no running build machine to pull the seed from")
                    return UNAVAILABLE
                seed_pull(machine(live[0]), lane)
                return 0
            info = seed_info()
            print(json.dumps(info, indent=1) if info else "no seed mirror")
            return 0
    except Unavailable as e:
        # Kept: the output is whoever asked's, and may be gone by the time somebody wonders why nothing ran.
        jlog("refused", cmd=" ".join(argv[:2])[:80], worktree=os.getcwd(), reason=str(e)[:400])
        say(f"no build machine: {e}")
        say("nothing was compiled locally (exit 75)")
        return UNAVAILABLE
    print(f"rbuild: unknown command {cmd!r} (see --help)", file=sys.stderr)
    return 2


if __name__ == "__main__":
    signal.signal(signal.SIGPIPE, signal.SIG_DFL)
    steady_output()
    sys.exit(main(sys.argv[1:]))
