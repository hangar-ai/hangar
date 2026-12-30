"""A `cargo test` step of a run (the box's side): its programs several at a time, and a target that fails once more, alone.

**Several at a time.** Cargo builds everything, then runs one program after the other: on 23 December 2026 the workspace's
124 programs and its doc tests took six minutes that way on a machine whose processors were mostly idle. Here cargo does all it
does, but what it starts (its `runner`, and `rustdoc` for the doc tests) is a script that notes the command, the folder and the
environment cargo gave it and returns at once. Then those same commands run for real, several at a time:

- the longest first, by what each took the last time on this machine (by its size, the first time);
- one that took long the last time in parts, processes of their own (its tests wait for each other: iced has one set of fonts, and
  one lock, for all the text of a process); a module's tests stay together, and all that the program lists must have run;
- as many at once as the processors and the memory left to this machine allow (at_once), shared with the other runs that are at
  their own programs just then (Programs.share);
- those of ALONE by themselves, after the others;
- each with a home (HOME) and a folder for its sockets (XDG_RUNTIME_DIR) of its own: the workspaces of the tests have the same
  names in every program, and so have the folder Hangar checks them in, and their sockets;
- each one's output kept apart and printed whole when it ends, under the line cargo prints for it.

What cargo said it ran and what was noted must be the same programs, one for one. When they are not, or anything else is not as
expected, the step runs cargo's way, one program after the other, and says so.

**A target that failed under the check's load runs once more, alone.** Other lanes build and test on the same machine: a test
with a fixed delay fails there, then passes alone. Each target that failed runs once more by itself (the same command, nothing
else running on the lane), and the step passes when every target passes the second time. The tests that failed the first time
(libtest's `failures:` list) are named as flaky, and remote.py sends them to the PC's log.

Never more than one extra run per target. A step that is not `cargo test`, a build that failed, or a target that fails twice
stays red, with the second run's output last. As with cargo, a step without --no-fail-fast stops at its first red target.

No machine and no cargo needed: python3 -B -m unittest discover -s scripts/remote/tests. Python 3.8 syntax (the box's).
"""
import concurrent.futures
import datetime
import json
import os
import re
import select
import shutil
import subprocess
import sys
import threading
import time

ANSI = re.compile(r"\x1b\[[0-9;?]*[ -/]*[@-~]")
TARGETS_FAILED = re.compile(r"^error: \d+ targets? failed:\s*$")
TARGET_ITEM = re.compile(r"^\s+`([^`]+)`\s*$")
RERUN = re.compile(r"to rerun pass `([^`]+)`")
FAILURES = re.compile(r"^failures:\s*$")
NAME = re.compile(r"^    (\S.*?)\s*$")
BUILD_FAILED = re.compile(r"^error: could not compile|^error: failed to (compile|run custom build)|^error: linking with")
PACKAGE = ("-p", "--package")
# This file as this run started with it: a call from another worktree may put its own version there before the programs start.
with open(os.path.abspath(__file__), encoding="utf-8") as _f:
    SOURCE = _f.read()
RUNNING = re.compile(r"^\s+Running (.+) \((.+)\)\s*$")
DOCTESTS = re.compile(r"^\s+Doc-tests (\S+)\s*$")
# A step with one of these is more, or less, than "build, then run every program": it is left to cargo.
CARGOS_OWN = ("--no-run", "--target", "--message-format", "--help", "-h", "--config", "--quiet", "-q", "--verbose", "-v", "-vv")
# The programs that run by themselves, after the others: {cargo's selector: why}.
ALONE = {}
# A program that still runs after this long is named: its output only comes at its end.
SLOW_S = 60
# A program that says nothing for this long will not end (a wait nobody ends, a window drawn over and over): it is stopped and
# red, its tests that had not ended named, and does not run again. The longest whole program takes two minutes and a half.
QUIET_S = 600
# What a program left behind may still say this long after its end, when it keeps its output open: no more is read then.
REST_S = 1
# A program that takes longer than this is run in parts of about this long, PARTS at most.
PART_S, PARTS = 10, 8
# A place left to the other runs looks this often whether it may be used again.
SHARE_S = 1
# What a test takes in a program never timed on this machine: only to tell which ones are long.
TEST_S = 0.02
OVER = re.compile(r"^test (\S+) has been running for over \d+ seconds$")
ENDED = re.compile(r"^test (\S+) \.\.\. ")
RESULT = re.compile(r"^test result: \w+\. (\d+) passed; (\d+) failed; (\d+) ignored; (\d+) measured;")


def plain(text):
    return ANSI.sub("", text).replace("\r\n", "\n").split("\n")


def is_test_step(argv):
    """`cargo test ...` (a toolchain `+x` argument may come first)."""
    return len(argv) >= 2 and argv[0] == "cargo" and [a for a in argv[1:] if not a.startswith("+")][:1] == ["test"]


def failed_targets(err_text):
    """cargo's `error: N targets failed:` list: ["-p hangar-app --bin hangar-ai", ...]. [] when there is none."""
    out, inside = [], False
    for line in plain(err_text):
        if TARGETS_FAILED.match(line):
            inside = True
        elif inside:
            m = TARGET_ITEM.match(line)
            if not m:
                inside = False
            else:
                out.append(m.group(1))
    return out


def build_failed(text):
    return any(BUILD_FAILED.match(line) for line in plain(text))


def failing_tests(out_text, err_text, targets):
    """{target: [names of the tests that failed in it]}, from libtest's `failures:` lists on stdout. Cargo prints a target's
    `Running` line and `error: test failed, to rerun pass `<target>`` on stderr, libtest's output on stdout: the two
    cannot be put in order, but both come one target at a time, in the same order. So the Nth test binary of stdout that
    did not end `test result: ok` is the Nth `to rerun pass` of stderr. When they do not add up (a crashed binary that
    printed nothing, say), a single failed target gets every name, and the others get none."""
    sections, current, listing = [], None, False
    for line in plain(out_text):
        if line.startswith("running ") and (line.endswith(" tests") or line.endswith(" test")):
            current = {"names": [], "ok": False}
            sections.append(current)
            listing = False
        elif current is None:
            continue
        elif line.startswith("test result: "):
            current["ok"] = line.startswith("test result: ok")
        elif FAILURES.match(line):
            listing = True
        elif listing:
            m = NAME.match(line)
            if m and not m.group(1).startswith("----"):
                if m.group(1) not in current["names"]:
                    current["names"].append(m.group(1))
            else:
                listing = False
    failed = [sec["names"] for sec in sections if not sec["ok"]]
    reruns = [m.group(1) for m in (RERUN.search(line) for line in plain(err_text)) if m]
    found = {t: [] for t in targets}
    if len(failed) == len(reruns):
        for target, names in zip(reruns, failed):
            if target in found:
                found[target] = names
    elif len(targets) == 1:
        found[targets[0]] = [n for names in failed for n in names]
    return found


def rerun_argv(argv, target):
    """Run only the failed target. Cargo can print a package-qualified target or a selector
    such as --lib alone. Keep build flags and the original arguments after --."""
    cut = argv.index("--") if "--" in argv else len(argv)
    head, tail = list(argv[:cut]), list(argv[cut:])
    retry = target.split()
    qualified = any(a in PACKAGE or a.startswith("--package=") for a in retry)
    selectors = ("--lib", "--doc", "--bins", "--tests", "--examples", "--benches", "--all-targets")
    named = ("--bin", "--test", "--example", "--bench")
    if qualified:
        selectors += ("--workspace", "--all")
        named += PACKAGE + ("--exclude",)
    out, i = [], 0
    while i < len(head):
        a = head[i]
        if a in named:
            i += 2
        elif a in selectors or a.partition("=")[0] in named or (qualified and a.startswith("-p")):
            i += 1
        else:
            out.append(a)
            i += 1
    at = next((k for k, a in enumerate(out) if a == "test" or a == "t"), len(out) - 1) + 1
    return out[:at] + retry + out[at:] + tail


def tee(argv, on_proc=None, **kw):
    """Runs argv with its output going on as it comes (stdout to stdout, stderr to stderr, as an unwrapped step) and
    kept: (code, stdout text, stderr text)."""
    proc = subprocess.Popen(argv, stdout=subprocess.PIPE, stderr=subprocess.PIPE, **kw)
    if on_proc:
        on_proc(proc)
    kept = {"out": [], "err": []}

    def pump(src, dst, name):
        for raw in iter(src.readline, b""):
            kept[name].append(raw)
            try:
                dst.buffer.write(raw)
                dst.buffer.flush()
            except (OSError, ValueError):
                pass

    threads = [threading.Thread(target=pump, args=(proc.stdout, sys.stdout, "out"), daemon=True),
               threading.Thread(target=pump, args=(proc.stderr, sys.stderr, "err"), daemon=True)]
    for t in threads:
        t.start()
    code = proc.wait()
    for t in threads:
        t.join()
    if on_proc:
        on_proc(None)
    return code, b"".join(kept["out"]).decode("utf-8", "replace"), b"".join(kept["err"]).decode("utf-8", "replace")


def flaky_line(target, tests):
    return "flaky under load: {} — {}".format(target, ", ".join(tests) if tests else "(the tests that failed were not listed)")


def run_test_step(argv, say, on_proc=None, **kw):
    """Runs a `cargo test` step. Returns (code, flaky, again): the step's code (0 when every failed target passed alone),
    [{"target", "tests"}] for the targets that failed under load and passed alone, and the targets that failed twice."""
    try:
        return side_by_side(argv, say, on_proc, **kw)
    except Unsure as e:
        if str(e):
            say("the test programs run one after the other, as cargo does: {}".format(e))
    code, out, err = tee(argv, on_proc, **kw)
    if code == 0:
        return 0, [], []
    targets = failed_targets(err)
    if not targets or build_failed(err) or build_failed(out):
        return code, [], []
    names = failing_tests(out, err, targets)
    return once_more(targets, names, code, lambda target: tee(rerun_argv(argv, target), on_proc, **kw)[0], say)


def once_more(targets, names, code, alone, say):
    """The second run of the targets that failed, by `alone(target)` -> its code. As run_test_step."""
    flaky, again, last = [], [], code
    for target in targets:
        say("{}: failed in the check; running it once more, alone".format(target))
        rc = alone(target)
        if rc == 0:
            flaky.append({"target": target, "tests": names.get(target, [])})
        else:
            again.append(target)
            last = rc
    if again:
        say("failed twice, alone too: {}".format(", ".join(again)))
    for f in flaky:
        say(flaky_line(f["target"], f["tests"]))
    return (last if again else 0), flaky, again


# ------------------------------------------------------------------------------------------------ several programs at a time
class Unsure(Exception):
    """The step cannot be run several programs at a time: why, or nothing when it was never meant to."""


# What cargo starts instead of a program: it notes, NUL after each, "program" or "doc", the folder, how many arguments, the
# arguments, then the environment as cargo gave it (the kernel's copy: a shell changes its own), closed by an empty one.
NOTE = """#!/bin/sh
{test}{{ printf '%s\\0' {kind} "$(pwd -P)" "$#" "$@" && cat /proc/$$/environ && printf '\\0'; }} >> '{notes}'
"""


def side_by_side(argv, say, on_proc=None, **kw):
    """run_test_step, several programs at a time. Unsure before any program has run, when it cannot."""
    env = kw.get("env") or os.environ
    cwd = os.path.realpath(kw.get("cwd") or ".")
    options = argv[:argv.index("--")] if "--" in argv else argv
    if any(a.partition("=")[0] in CARGOS_OWN for a in options) or env.get("HANGAR_TESTS_AT_ONCE") == "1":
        raise Unsure()
    if not os.path.exists("/proc/self/environ") or env.get("RUSTDOC"):
        raise Unsure("it is not a Linux machine with cargo's own rustdoc")
    folder = os.path.join(os.path.join(cwd, env.get("CARGO_TARGET_DIR") or "target"), "test-programs")
    try:
        code, headers, artifacts, ran = build(argv, folder, on_proc, **kw)
        if ran:
            raise ValueError("cargo ran them itself")
        if code != 0:
            return code, [], []  # nothing cargo starts can fail here: the build did, and it said why
        programs = noted(folder, headers, artifacts, cwd)
        if artifacts and not programs:
            raise ValueError("it built tests and started none")
    except (OSError, ValueError, KeyError, IndexError) as e:
        raise Unsure("cargo's programs could not be listed: {}".format(e if type(e) is ValueError else repr(e)))
    if not programs:
        return 0, [], []
    fail_fast = "--no-fail-fast" not in options
    built = built_with(options)
    for p in programs:
        p["timed"] = " ".join([p["target"]] + built)
    results = run_programs(programs, folder, fail_fast, False, on_proc, **kw)
    red = [r for r in results if r["code"] != 0]
    if not red:
        # A program left without a result is not a green one.
        return (0 if {r["target"] for r in results} == {p["target"] for p in programs} else 101), [], []
    if fail_fast:
        return red[0]["code"], [], []
    parts, names = {}, {}
    for r in red:
        parts.setdefault(r["target"], []).append(r["program"])
        names.setdefault(r["target"], []).extend(r["tests"])

    stuck = [t for t in parts if any(r.get("stuck") for r in red if r["target"] == t)]
    if stuck:
        say("stopped, and not run again: {}".format(", ".join(stuck)))

    def alone(target):
        second = run_programs(parts[target], folder, fail_fast, True, on_proc, **kw)
        return next((r["code"] for r in second if r["code"]), 0 if len(second) == len(parts[target]) else 101)

    code, found, again = once_more([t for t in parts if t not in stuck], names, 101, alone, say)
    return (101 if stuck else code), found, stuck + again


def built_with(options):
    """The step's options that make another program of the same target, with other tests: its times are kept apart."""
    out, value = [], False
    for a in options:
        name = a.partition("=")[0]
        if value or name in ("--no-default-features", "--all-features", "--features", "-F", "--release", "-r", "--profile"):
            out.append(a)
        value = not value and a in ("--features", "-F", "--profile")
    return out


def build(argv, folder, on_proc, **kw):
    """Cargo's own run of the step, whose programs are only noted: (its code, its `Running` and `Doc-tests` lines, {program:
    (kind, name)}, whether one ran and failed all the same). All else it says goes on as it comes."""
    os.makedirs(folder, exist_ok=True)
    notes = os.path.join(folder, "notes")
    if "'" in notes or '"' in notes:
        raise ValueError(notes)
    open(notes, "wb").close()
    scripts = {"runner": NOTE.format(test="", kind="program", notes=notes),
               "rustdoc": NOTE.format(test='case " $* " in *" --test "*) ;; *) exec rustdoc "$@" ;; esac\n', kind="doc", notes=notes)}
    for name, text in scripts.items():
        path = os.path.join(folder, name)
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
        os.chmod(path, 0o755)
    at = argv.index("test") + 1
    noting = ["--message-format=json-render-diagnostics", "--config", "target.'cfg(all())'.runner=\"{}/runner\"".format(folder),
              "--config", "build.rustdoc=\"{}/rustdoc\"".format(folder)]
    proc = subprocess.Popen(argv[:at] + noting + argv[at:], stdout=subprocess.PIPE, stderr=subprocess.PIPE, **kw)
    if on_proc:
        on_proc(proc)
    headers, artifacts, ran = [], {}, []

    def messages():
        for raw in iter(proc.stdout.readline, b""):
            try:
                said = json.loads(raw)
                if said.get("executable") and said["profile"]["test"]:
                    artifacts[os.path.realpath(said["executable"])] = (said["target"]["kind"][0], said["target"]["name"])
            except (ValueError, KeyError, TypeError, AttributeError):
                pass_on(sys.stdout, raw)

    def words():
        for raw in iter(proc.stderr.readline, b""):
            line = plain(raw.decode("utf-8", "replace"))[0]
            if RUNNING.match(line) or DOCTESTS.match(line):
                headers.append(raw.decode("utf-8", "replace").rstrip("\r\n"))
            else:
                if RERUN.search(line):
                    ran.append(line)
                pass_on(sys.stderr, raw)

    readers = [threading.Thread(target=t, daemon=True) for t in (messages, words)]
    for t in readers:
        t.start()
    code = proc.wait()
    for t in readers:
        t.join()
    if on_proc:
        on_proc(None)
    return code, headers, artifacts, bool(ran)


def pass_on(stream, raw):
    try:
        stream.buffer.write(raw)
        stream.buffer.flush()
    except (OSError, ValueError):
        pass


SELECTOR = {"bin": "--bin {}", "test": "--test {}", "example": "--example {}", "bench": "--bench {}"}


def noted(folder, headers, artifacts, cwd):
    """The programs of the notes, each checked against the line cargo printed for it."""
    with open(os.path.join(folder, "notes"), "rb") as f:
        words = [w.decode("utf-8", "surrogateescape") for w in f.read().split(b"\0")]
    programs, i = [], 0
    while i < len(words) - 1:
        kind, where, count = words[i], words[i + 1], int(words[i + 2])
        args, i = words[i + 3:i + 3 + count], i + 3 + count
        end = words.index("", i)
        env, i = dict(w.split("=", 1) for w in words[i:end]), end + 1
        for ours in ("HANGAR_TESTS_AT_ONCE", "HANGAR_TEST_TIMES", "HANGAR_TEST_QUIET_S"):
            env.pop(ours, None)
        programs.append({"kind": kind, "cwd": where, "argv": args, "env": env})
    if len(programs) != len(headers):
        raise ValueError("cargo ran {} programs, {} were noted".format(len(headers), len(programs)))
    for p, header in zip(programs, headers):
        line, package = plain(header)[0], p["env"]["CARGO_PKG_NAME"]
        if p["kind"] == "doc":
            name = p["argv"][p["argv"].index("--crate-name") + 1]
            same = DOCTESTS.match(line) and DOCTESTS.match(line).group(1).replace("-", "_") == name
            p["argv"], selector = ["rustdoc"] + without_runner(p["argv"]), "--doc"
        else:
            path = os.path.realpath(p["argv"][0])
            same = RUNNING.match(line) and os.path.realpath(os.path.join(cwd, RUNNING.match(line).group(2))) == path
            kind, name = artifacts[path]
            selector = SELECTOR.get(kind, "--lib").format(name)
        if not same:
            raise ValueError("cargo said {!r} and started {!r}".format(line.strip(), p["argv"][:1]))
        p.update(header=header, target="-p {} {}".format(package, selector))
    if len({p["target"] for p in programs}) != len(programs):
        raise ValueError("two programs have the same name")
    return programs


def without_runner(args):
    """rustdoc's arguments without cargo's `runner`, which was only there to note."""
    out, i = [], 0
    while i < len(args):
        if args[i] in ("--test-runtool", "--test-runtool-arg"):
            i += 2
        else:
            out.append(args[i])
            i += 1
    return out


def run_programs(programs, folder, fail_fast, alone, on_proc, **kw):
    """Runs them by this file in a process of its own, so that what stops a step stops them all: [{"target", "code", "tests"}],
    in the order they were given, a program run in parts once for each. `alone`: one after the other, as they are."""
    plan, done, mine = (os.path.join(folder, name) for name in ("plan.json", "done.json", "flaky.py"))
    try:
        if os.path.exists(done):
            os.remove(done)
        with open(plan, "w", encoding="utf-8") as f:
            json.dump({"programs": programs, "fail_fast": fail_fast, "alone": alone}, f)
        with open(mine, "w", encoding="utf-8") as f:
            f.write(SOURCE)
        proc = subprocess.Popen([sys.executable, "-B", mine, "programs", folder], **kw)
    except OSError as e:  # a full disk: no result is a red step
        note("the test programs could not be started: {!r}".format(e))
        return []
    if on_proc:
        on_proc(proc)
    proc.wait()
    if on_proc:
        on_proc(None)
    try:
        with open(done, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return []


def processors():
    """Those this machine really has for us: a rented one shows the host's, with a quota."""
    count = len(os.sched_getaffinity(0))
    for quota, period in (("cpu.max", None), ("cpu/cpu.cfs_quota_us", "cpu/cpu.cfs_period_us")):
        try:
            words = read_word("/sys/fs/cgroup/" + quota) + (read_word("/sys/fs/cgroup/" + period) if period else [])
            if int(words[0]) > 0:
                count = min(count, max(1, int(words[0]) // int(words[1])))
        except (OSError, ValueError, IndexError):
            pass
    return count


def memory_left():
    """Bytes this machine can still give, its cgroup's limit included."""
    left = 0
    with open("/proc/meminfo", encoding="utf-8") as f:
        for line in f:
            if line.startswith("MemAvailable:"):
                left = int(line.split()[1]) * 1024
    for limit, used, stat, cache in (("memory.max", "memory.current", "memory.stat", "inactive_file"),
                                     ("memory/memory.limit_in_bytes", "memory/memory.usage_in_bytes", "memory/memory.stat",
                                      "total_inactive_file")):
        try:
            words = read_word("/sys/fs/cgroup/" + stat)
            kept = int(words[words.index(cache) + 1])
            left = min(left, int(read_word("/sys/fs/cgroup/" + limit)[0]) - int(read_word("/sys/fs/cgroup/" + used)[0]) + kept)
        except (OSError, ValueError, IndexError):
            pass
    return left


def read_word(path):
    with open(path, encoding="utf-8") as f:
        return f.read().split()


# What one program takes at most, in processors kept busy and in memory: how many run at once comes from it (measured, see
# docs/native/remote-build.md).
PROCESSORS_EACH, MEMORY_EACH = 4, 1 << 30
# The tests of one program that run at once beside other programs: this share of the processors, where libtest takes them all.
THREADS_SHARE = 4


def at_once():
    asked = os.environ.get("HANGAR_TESTS_AT_ONCE", "")
    if asked.isdigit() and int(asked):
        return int(asked)
    return max(1, min(processors() // PROCESSORS_EACH, memory_left() // MEMORY_EACH))


def runs_here(proc="/proc"):
    """How many runs are at their test programs on this machine: the lanes share it. Each has a folder of its own."""
    folders = set()
    for pid in filter(str.isdigit, os.listdir(proc)):
        try:
            with open(os.path.join(proc, pid, "cmdline"), "rb") as f:
                words = f.read().split(b"\0")
        except OSError:
            continue
        if words[1:2] == [b"-B"] and words[3:4] == [b"programs"] and words[2].endswith(b"/flaky.py"):
            folders.add(words[4])
    return max(1, len(folders))


class Programs:
    """The programs of a plan, run several at a time in this process's group."""

    def __init__(self, folder):
        with open(os.path.join(folder, "plan.json"), encoding="utf-8") as f:
            plan = json.load(f)
        self.folder, self.programs, self.fail_fast, self.alone = folder, plan["programs"], plan["fail_fast"], plan["alone"]
        self.times_file = os.environ.get("HANGAR_TEST_TIMES") or os.path.join(folder, "times.json")
        self.times = read_times(self.times_file)
        self.results, self.lock, self.stopped = {}, threading.Lock(), False
        self.lanes = 1
        self.threads = 0  # of tests in one program: libtest's own choice, as many as processors
        # Alone, it shows its output as it comes; a part never does: how many tests it ran is read there.
        self.live = len(self.programs) == 1 and "parts" not in self.programs[0]

    def weight(self, p):
        """Its last time here; never run here yet, before all others, the biggest first."""
        if timed(p) in self.times:
            return (0, self.times[timed(p)] / p.get("parts", 1))
        try:
            return (1, os.path.getsize(p["argv"][0]))
        except OSError:
            return (1, 0)

    def run(self):
        t0 = time.time()
        lanes = 1 if self.alone or self.live else at_once()
        if lanes > 1:
            self.threads = max(4, processors() // THREADS_SHARE)
            with concurrent.futures.ThreadPoolExecutor(lanes) as pool:
                split = pool.map(lambda p: in_parts(p, self.times.get(timed(p)), lanes), self.programs)
                self.programs = [part for parts in split for part in parts]
        for n, p in enumerate(self.programs):
            p["n"] = n
        order = sorted(self.programs, key=self.weight, reverse=True)
        beside, alone = [p for p in order if p["target"] not in ALONE], [p for p in order if p["target"] in ALONE]
        self.lanes = lanes = min(lanes, len(beside))
        if not self.live and not self.alone:
            split = sorted({"{} in {} parts".format(p["target"], p["parts"]) for p in order if "parts" in p})
            note("{} test programs, {} at a time{}{}".format(
                len({p["target"] for p in order}), lanes, "; " + ", ".join(split) if split else "",
                "; by themselves after them: " + ", ".join(p["target"] for p in alone) if alone else ""))
        workers = [threading.Thread(target=self.work, args=(beside, n)) for n in range(lanes)]
        for w in workers:
            w.start()
        for w in workers:
            w.join()
        self.work(alone, 0)
        for p in self.programs:
            if p["n"] not in self.results and not (self.stopped and self.fail_fast):
                self.lost(p, "no result")
        self.close([self.results[n] for n in sorted(self.results)], time.time() - t0)

    def share(self):
        """How many of its places this run may use now: all of them by itself, else its part, so that three runs keep the
        machine as busy as one does. Nobody shares a number that was asked for."""
        if self.lanes == 1 or os.environ.get("HANGAR_TESTS_AT_ONCE", "").isdigit():
            return self.lanes
        runs = runs_here()
        return (self.lanes + runs - 1) // runs

    def work(self, queue, n):
        while True:
            while n and queue and not (self.stopped and self.fail_fast) and n >= self.share():
                time.sleep(SHARE_S)  # the first place never waits: a run always goes on
            with self.lock:
                if not queue or (self.stopped and self.fail_fast):
                    return
                p = queue.pop(0)
            try:
                self.one(p, n)
            except Exception as e:  # a full disk, say: it did not run, or nobody knows how it went
                self.lost(p, repr(e))

    def lost(self, p, why):
        """A program without a verdict is red: it runs again, alone, as any red one."""
        with self.lock:
            say_out(p["header"], "\n[rbuild-box] could not be run: {}\n".format(why), failure(p, 101))
            self.stopped = True
            self.results[p["n"]] = {"target": p["target"], "code": 101, "s": 0, "tests": [], "program": p}

    def one(self, p, n):
        env, own = own_folders(p["env"], self.folder, n)
        if self.threads and p["target"] not in ALONE:
            env.setdefault("RUST_TEST_THREADS", str(self.threads))
        header = p["header"] + (" part {} of {}".format(p["part"], p["parts"]) if "parts" in p else "") + "\n"
        t0, slow = time.time(), threading.Timer(SLOW_S, note, ("still running after {} s: {}".format(SLOW_S, p["target"]),))
        slow.daemon = True
        if self.live:
            say_out(header)
        else:
            slow.start()
        try:
            code, said, why, stuck = started(p, env, self.live)
        finally:
            slow.cancel()
            for folder in own:
                shutil.rmtree(folder, ignore_errors=True)
        text = said.decode("utf-8", "replace")
        if code == 0 and "parts" in p and p["tests"] not in tests_run(text):
            code, why = 101, "[rbuild-box] {} tests were asked of this part, {} ran\n".format(p["tests"], (tests_run(text) or [0])[-1])
        end = ("\n" if said and not said.endswith(b"\n") else "") + (failure(p, code) + why if code else "")
        with self.lock:
            say_out(*((end,) if self.live else (header, said, end)))
            self.stopped = self.stopped or code != 0
            self.results[p["n"]] = {"target": p["target"], "code": 101 if code else 0, "s": round(time.time() - t0, 2)}
            if code:
                self.results[p["n"]].update(tests=names_of_failures(text), program=p)
            if stuck:
                self.results[p["n"]]["stuck"] = True

    def close(self, results, took):
        red = list(dict.fromkeys(r["target"] for r in results if r["code"] != 0))
        if not self.live and not self.alone:
            longest = sorted(results, key=lambda r: -r["s"])[:3]
            note("{} test programs in {:.0f} s, {:.0f} s one after the other; the longest: {}".format(
                len({r["target"] for r in results}), took, sum(r["s"] for r in results),
                ", ".join("{} {:.0f} s".format(r["target"], r["s"]) for r in longest)))
            if len(results) < len(self.programs):
                note("{} not run, after a red one".format(len(self.programs) - len(results)))
            else:
                # The time of a whole program only: a few of its tests, or one that stopped at a failure, say nothing of it.
                taken, short = {}, {p["target"] for p in self.programs if some_tests(p)} | set(red)
                for p in self.programs:
                    if p["target"] not in short:
                        taken[timed(p)] = round(taken.get(timed(p), 0) + self.results[p["n"]]["s"], 2)
                try:
                    # read again: the other lanes of the machine write theirs there
                    write_json(self.times_file, {**read_times(self.times_file), **taken})
                except OSError as e:  # they only tell the next run what is long
                    note("the times of the test programs could not be kept: {!r}".format(e))
        if red and not self.fail_fast:
            pass_on(sys.stderr, "error: {} target{} failed:\n{}\n".format(
                len(red), "s" if len(red) > 1 else "", "\n".join("    `{}`".format(t) for t in red)).encode())
        write_json(os.path.join(self.folder, "done.json"), results)


def started(p, env, show):
    """Runs a program to its end: (its code, all it said, why it has none of its own, whether it was stopped). `show`: what it says also goes on as it
    comes, in the pieces it comes in. Its output is a pipe, as behind cargo's `tee`: a file would be emptied by a test that opens
    /dev/stderr. A process it leaves behind may keep that pipe open: once the program is over, what is there is read, no more."""
    try:
        proc = subprocess.Popen(p["argv"], cwd=p["cwd"], env=env, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    except OSError as e:
        return 101, b"", "could not execute process: {}\n".format(e), False
    quiet = float(os.environ.get("HANGAR_TEST_QUIET_S") or QUIET_S)
    kept, until, stuck, heard = [], None, False, time.monotonic()
    with proc.stdout as pipe:
        while until is None or time.time() < until:
            if select.select([pipe], [], [], 0.05 if until is None else 0)[0]:
                raw = os.read(pipe.fileno(), 1 << 16)
                if not raw:
                    break
                kept.append(raw)
                heard = time.monotonic()
                if show:
                    pass_on(sys.stdout, raw)
            elif until is not None:
                break
            if until is None and proc.poll() is not None:
                until = time.time() + REST_S
            elif until is None and time.monotonic() - heard > quiet:
                proc.kill()
                stuck, until = True, time.time() + REST_S
    said = b"".join(kept)
    if stuck:
        proc.wait()
        names = not_ended(said.decode("utf-8", "replace"))
        return 101, said, "[rbuild-box] stopped: it said nothing for {:g} s. {}\n".format(
            quiet, "Not ended: " + ", ".join(names) if names else "It did not say which test was running"), True
    return proc.wait(), said, "", False


def not_ended(text):
    """The tests libtest said were long, and that never ended."""
    names = []
    for line in plain(text):
        over, ended = OVER.match(line), ENDED.match(line)
        if over and over.group(1) not in names:
            names.append(over.group(1))
        elif ended and ended.group(1) in names:
            names.remove(ended.group(1))
    return names


def timed(p):
    """The name its time is kept under."""
    return p.get("timed", p["target"])


def some_tests(p):
    """Whether the step gave this program arguments of its own (a filter, --exact, --ignored): not all its tests, then."""
    return "--test-args" in p["argv"] if p["kind"] == "doc" else "parts" not in p and len(p["argv"]) > 1


def own_folders(env, folder, n):
    """The environment of the program that runs in place `n`, with a home and a runtime folder of its own: (it, the folders).
    The caches of the home (fonts, compiled shaders and modules) stay the machine's."""
    env, base = dict(env), env.get("XDG_RUNTIME_DIR")
    paths = []
    for name in ("h", "p"):
        path = os.path.join(base or folder, "{}{}".format(name, n))
        shutil.rmtree(path, ignore_errors=True)
        while os.path.lexists(path):  # a process that a test left behind still writes there
            path += "_"
            shutil.rmtree(path, ignore_errors=True)
        os.makedirs(path, mode=0o700)
        paths.append(path)
    home, runtime = paths
    if env.get("HOME"):
        cache = os.path.join(env["HOME"], ".cache")
        os.makedirs(cache, exist_ok=True)
        os.symlink(cache, os.path.join(home, ".cache"))
        # what cargo and rustup find there without being told, for the tests that build
        for name, there in (("CARGO_HOME", ".cargo"), ("RUSTUP_HOME", ".rustup")):
            env.setdefault(name, os.path.join(env["HOME"], there))
        env["HOME"] = home
    if base:
        env["XDG_RUNTIME_DIR"] = runtime
    return env, (home, runtime)


def in_parts(p, took, lanes):
    """The program as it is, or its parts when it takes long: each a share of its modules. `took`: its last time, if any."""
    if p["kind"] != "program" or len(p["argv"]) > 1 or (took is not None and took < PART_S):
        return [p]
    try:
        out = subprocess.run(p["argv"] + ["--list", "--format", "terse"], cwd=p["cwd"], env=p["env"], stdin=subprocess.DEVNULL,
                             stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=30)
    except (OSError, subprocess.SubprocessError):
        return [p]
    names = [line.rpartition(": ") for line in out.stdout.decode("utf-8", "replace").splitlines() if line]
    if out.returncode or not names or any(kind != "test" for _, _, kind in names):
        return [p]
    count = min(PARTS, lanes, int((len(names) * TEST_S if took is None else took) // PART_S) + 1)
    modules = {}
    for name, _, _ in names:
        modules.setdefault(name.rpartition("::")[0], []).append(name)
    shares = [[] for _ in range(min(count, len(modules)))]
    for module in sorted(modules.values(), key=len, reverse=True):
        min(shares, key=len).extend(module)
    if len(shares) < 2:
        return [p]
    return [{**p, "argv": p["argv"] + ["--exact"] + share, "tests": len(share), "part": n + 1, "parts": len(shares)}
            for n, share in enumerate(shares)]


def tests_run(text):
    """How many tests each `test result:` line says were run or ignored: the program's own, last, and those of the programs its
    tests start (some start themselves again)."""
    return [sum(map(int, m.groups())) for m in map(RESULT.match, plain(text)) if m]


def note(text):
    pass_on(sys.stderr, "[rbuild-box] {}\n".format(text).encode("utf-8", "surrogateescape"))


def read_times(path):
    try:
        with open(path, encoding="utf-8") as f:
            return {name: s for name, s in json.load(f).items() if isinstance(s, (int, float))}
    except (OSError, ValueError, AttributeError):
        return {}


def write_json(path, data):
    mine = "{}.{}".format(path, os.getpid())
    try:
        with open(mine, "w", encoding="utf-8") as f:
            json.dump(data, f)
        os.replace(mine, path)
    except OSError:
        if os.path.exists(mine):
            os.remove(mine)
        raise


def say_out(*parts):
    """One block on stdout, whole."""
    try:
        for part in parts:
            sys.stdout.buffer.write(part if isinstance(part, bytes) else part.encode("utf-8", "surrogateescape"))
        sys.stdout.buffer.flush()
    except OSError:
        pass


def failure(p, code):
    """What cargo prints after a program that failed."""
    how = "signal: {}".format(-code) if code < 0 else "exit status: {}".format(code)
    crash = "" if code == 101 else "\nCaused by:\n  process didn't exit successfully: `{}` ({})\n".format(p["argv"][0], how)
    return "error: {} failed, to rerun pass `{}`\n{}".format("doctest" if p["kind"] == "doc" else "test", p["target"], crash)


def names_of_failures(text):
    """The tests of libtest's `failures:` list in one program's output."""
    names, listing = [], False
    for line in plain(text):
        if FAILURES.match(line):
            listing = True
        elif listing:
            m = NAME.match(line)
            if not m or m.group(1).startswith("----"):
                listing = False
            elif m.group(1) not in names:
                names.append(m.group(1))
    return names


def log_flaky(path, worktree, steps, now=None):
    """The PC's side: appends one line per flaky target of the run's steps (the `flaky` of each step the box reported) to
    the small log (~/.local/state/hangar-rbuild/flaky.jsonl): time, worktree, target, tests. Returns the lines written."""
    when = (now or datetime.datetime.now()).isoformat(timespec="seconds")
    lines = [{"time": when, "worktree": worktree, "step": s.get("name"), "target": f["target"], "tests": f["tests"]}
             for s in steps for f in s.get("flaky") or []]
    if lines:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "a", encoding="utf-8") as out:
            out.write("".join(json.dumps(line) + "\n" for line in lines))
    return lines


if __name__ == "__main__" and sys.argv[1:2] == ["programs"]:
    Programs(sys.argv[2]).run()
