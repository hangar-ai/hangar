#!/usr/bin/env python3
"""hangar-rbuild, the build machine's side: run by scripts/remote/hangar_rbuild.py over SSH on the rented box.

  remote.py hello <idle-min>   state of the box (JSON), and a contact for the watchdog
  remote.py run <payload>      takes a lane, frees disk if short, waits for the PC's "go" (the sources are synced
                               meanwhile), runs the steps. With "affected" in the payload, the line after "go" lists the
                               files that differ from origin/main and affected.plan() picks the crates to check
  remote.py seed-out <lane> [<min-free-gb> <min-free-pct>]
                               copies the lane's dependency artifacts to /root/hb/seed-out, for the PC's mirror
  remote.py seed-pulled <created>
                               the PC has that seed-out: it becomes /root/hb/seed, in place of the older one
  remote.py seed-in            installs the mirror the PC pushed to /root/hb/seed-in as /root/hb/seed
  remote.py measure <lane>     writes down what the lane's target holds (a run starts it as it ends)
  remote.py disk               free disk, and the size of each lane and seed (for `rbuild status`)

Lanes: /root/hb/lanes/<n>/src (a copy of the caller's worktree) and /root/hb/lanes/<n>/target, one run at a time
each (flock on /root/hb/lanes/<n>.lock). A run prefers the lane its worktree used last, then the one used longest
ago: every lane holds a recent build of the same workspace, so a new worktree, or the scratch worktree of a
delivery check, starts warm. A lane without a target starts from /root/hb/seed (the dependencies of the last
mirror) when it was built by the same rustc.

Disk: before a run writes anything, the box keeps max(<min-free-gb>, <min-free-pct> % of its disk) free. Short of
it, it frees what can be rebuilt, least useful first, and never a lane another run holds: an abandoned seed-out, the
incremental caches and examples of idle lanes (least recently used first), their whole targets, then the run's own
lane. Still short, the run is refused (the PC exits with 75) before a byte is synced.
"""
import base64
import contextlib
import fcntl
import glob
import hashlib
import json
import os
import select
import shutil
import signal
import subprocess
import sys
import threading
import time

import affected
import flaky
import together
import trim

HB = "/root/hb"
LANES = f"{HB}/lanes"
STATE = f"{HB}/state"
TOOLS, TOOLS_KEPT_S = f"{HB}/v", 24 * 3600  # each version of these scripts (hangar_rbuild.py's send_tools)
SEED = f"{HB}/seed"
SEED_OUT = f"{HB}/seed-out"
SEED_IN = f"{HB}/seed-in"
CARGO_HOME = "/root/.cargo"
RUSTUP_HOME = "/root/.rustup"
# Never pruned from a lane's copy of the worktree: target/ holds the kits' wasm build that hangar-kit-host's
# tests make there (tests/tabs.rs), dist-mobile/ is the phone app's stub (an empty folder, as in the CI).
KEEP = {"target", "dist-mobile"}
RUNTIME_DIR = "/tmp/hb-runtime"
GB = 10 ** 9
# What a lane loses first when the disk is short: rustc's incremental caches (the old layout's debug/incremental,
# and the build-dir layout's per-unit ones) and the examples `cargo test` links. The next build redoes them.
LIGHT = ["debug/incremental", "debug/build/*/*/incremental", "debug/examples"]
# A seed-out the PC has not taken this long after it was made is an abandoned pull (the PC promotes it within a
# minute or two of making it).
SEED_OUT_STALE_S = 1800
# A step that fails with less than this free is put down to the disk, not to the code.
DISK_FULL = 2 * GB
# What a lane holds once it has built the workspace: a busy one that holds less is still growing.
BUILT_LANE = 22 * GB
# What a seed saves an empty lane: a check from it took 213 s, a cold one 410 (docs/native/remote-build.md). A copy that
# would take longer is given up for a cold build. Its speed is that of its last COPY_SEEN_S seconds: the first ones only
# fill the memory, and a slow disk shows after.
SEED_WORTH_S = 200
COPY_SEEN_S = 10
SEED_BYTES = 36 * GB  # one whose size could not be read in SIZE_WITHIN_S, which says a slow disk (36.5 GB, 31 December 2026)
# A lane's size is measured after its runs, in the background, once in this long at most.
SIZE_HOLDS_S = 600
# What a run waits for the size of a seed nobody measured yet, or for those of all such lanes together.
SIZE_WITHIN_S = 5


def emit(tag, data):
    try:
        sys.stdout.write(f"@@HB-{tag} {json.dumps(data)}\n")
        sys.stdout.flush()
    except OSError:
        pass


def say(text):
    try:
        print(f"[rbuild-box] {text}", file=sys.stderr, flush=True)
    except OSError:
        pass


def touch(path):
    with open(path, "a"):
        pass
    os.utime(path, None)


def contact():
    os.makedirs(STATE, exist_ok=True)
    touch(f"{STATE}/contact")


def read(path, default=""):
    try:
        with open(path, encoding="utf-8") as f:
            return f.read()
    except OSError:
        return default


def write(path, text):
    with open(path + ".tmp", "w", encoding="utf-8") as f:
        f.write(text)
    os.replace(path + ".tmp", path)


# The rented machine's graphics card is never the tests': they draw with Mesa's software drivers, as on a GitHub runner.
# On 23 December 2026 the threads of hangar-model3d's tests stopped each other for good in the card's own driver.
SOFTWARE_DRAWING = {"VK_ICD_FILENAMES": "/usr/share/vulkan/icd.d/lvp_icd.x86_64.json",
                    "__EGL_VENDOR_LIBRARY_FILENAMES": "/usr/share/glvnd/egl_vendor.d/50_mesa.json"}


def base_env(color="never"):
    """The CI's environment for cargo, from scratch: nothing of the PC's (no HANGAR_PORT_BASE, no CARGO_TARGET_DIR)."""
    return {
        **{name: path for name, path in SOFTWARE_DRAWING.items() if os.path.exists(path)},
        "HOME": "/root", "USER": "root", "LANG": "C.UTF-8", "LC_ALL": "C.UTF-8",
        "PATH": f"{CARGO_HOME}/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
        "CARGO_HOME": CARGO_HOME, "RUSTUP_HOME": RUSTUP_HOME,
        "CARGO_TERM_COLOR": color, "TERM": "xterm-256color" if color == "always" else "dumb",
        # ci.yml: file and line in a backtrace without the full debug info (less to compile, link and keep).
        "CARGO_PROFILE_DEV_DEBUG": "line-tables-only",
        # ci.yml, Tests step: the views' tests draw with iced_test's software renderer.
        "ICED_TEST_BACKEND": "tiny-skia",
        "CI": "true",
        # set on a GitHub runner; without it, GTK and D-Bus clients in the tests print an error each
        "XDG_RUNTIME_DIR": RUNTIME_DIR,
    }


# The runs whose crates are compiled with several threads each: a worktree's builds, tests and checks. Never a release's,
# whose programs people run: it keeps the compiler as it is shipped. (cargo clippy puts its own driver there instead.)
THREADED = ("cargo", "check", "check part")
THREADS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "rustc-threads.sh")


def wrapper():
    """The compiler's wrapper, from the one place all versions of these scripts share as long as it is the same: cargo names what
    it builds after its path, and each new version would build the workspace's crates again."""
    shared = f"{HB}/bin/rustc-threads.sh"
    return shared if read(shared) == read(THREADS) and os.access(shared, os.X_OK) else THREADS


def threads_env(payload):
    if payload.get("kind") in THREADED and payload.get("threads") != "0":
        return {"RUSTC_WORKSPACE_WRAPPER": wrapper()}
    return {}


def old_tools():
    """Deletes the versions of these scripts (v/<hash>) that no call asked for since a day and that no process runs from."""
    commands = []
    for path in glob.glob("/proc/[0-9]*/cmdline"):
        with contextlib.suppress(OSError):
            with open(path, "rb") as f:
                commands.append(f.read())
    try:
        versions = os.listdir(TOOLS)
    except OSError:
        return 0
    for name in versions:
        folder = f"{TOOLS}/{name}"
        with contextlib.suppress(OSError):
            if not any(f"{folder}/".encode() in c for c in commands) and time.time() - os.path.getmtime(folder) > TOOLS_KEPT_S:
                shutil.rmtree(folder, ignore_errors=True)
    return 0


def tests_env(payload, step):
    """What flaky.py is told of a test step: what each program took, for every lane, and whether one starts as soon as it is built."""
    early = step.get("as_built") and payload.get("as_built") != "0"
    return {"HANGAR_TEST_TIMES": f"{STATE}/test-times.json", **({"HANGAR_TESTS_AS_BUILT": "1"} if early else {})}


def rustc_version():
    r = subprocess.run([f"{CARGO_HOME}/bin/rustc", "-vV"], capture_output=True, text=True, env=base_env())
    return r.stdout.strip()


def seed_key(rustc, src):
    lock = read(os.path.join(src, "Cargo.lock"))
    return hashlib.sha256((rustc + "\0" + lock).encode()).hexdigest()[:16]


def lane_meta(i):
    try:
        return json.loads(read(f"{LANES}/{i}.json", "{}"))
    except ValueError:
        return {}


# How often a run that waits looks at the lanes.
QUEUE_LOOK_S = 2


def try_lock(i):
    f = open(f"{LANES}/{i}.lock", "a")
    try:
        fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        return f
    except BlockingIOError:
        f.close()
        return None


def pc_gone():
    """Whether the other end of stdin is closed, without reading what it wrote."""
    stdin = select.poll()
    stdin.register(0, select.POLLHUP)
    return any(event & select.POLLHUP for _, event in stdin.poll(0))


def turn(payload):
    """What takes a lane first: a release (0), a delivery's check (1), then every other run (2)."""
    kind = str(payload.get("kind", ""))
    if kind == "release" or str(payload.get("key", "")).startswith("release-"):
        return 0
    return 1 if kind.startswith("check") else 2


def stopped(pid):
    """Whether process `pid` is held by a signal: it takes no lane, whatever its place."""
    return read(f"/proc/{pid}/stat").rpartition(")")[2].split()[:1] == ["T"]


class Place:
    """A run's place among those that wait: a file of lanes/queue, named by what goes first, and locked. The lock goes with
    the run, however it ends, so one that is gone holds nobody. The runs of an older remote.py have no place: they take the
    lane they find free, as they did."""

    def __init__(self, first, count):
        self.folder = f"{LANES}/queue"
        os.makedirs(self.folder, exist_ok=True)
        self.name = f"{first}-{time.time_ns():020d}-{os.getpid()}-{count}"
        self.path = f"{self.folder}/{self.name}"
        # Under another name until it is locked: the others drop a place nobody holds.
        self.file = open(f"{self.folder}/.{self.name}", "a")
        fcntl.flock(self.file, fcntl.LOCK_EX)
        os.rename(f"{self.folder}/.{self.name}", self.path)

    def ahead(self):
        """For each run that goes before this one, how many lanes it may take: it waits for one of the first ones."""
        lanes = []
        for name in sorted(os.listdir(self.folder)):
            if name.startswith("."):
                continue  # not in the queue yet
            if name >= self.name:
                break
            try:
                _, _, pid, count = name.split("-")
                pid, count = int(pid), int(count)
                with open(f"{self.folder}/{name}", "a") as f:
                    fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
                    os.unlink(f"{self.folder}/{name}")  # its run is gone
            except BlockingIOError:
                if not stopped(pid):
                    lanes.append(count)
            except (OSError, ValueError):
                continue
        return lanes

    def __enter__(self):
        return self

    def __exit__(self, *_):
        try:
            os.unlink(self.path)
        except OSError:
            pass
        self.file.close()
        return False


def acquire(count, key, patience=None, gone=lambda: False, first=2):
    """A lane, its lock held. All busy: waits for one in its turn (`first`, see turn(), then the longest wait), `patience`
    seconds at most when given -> None then, as when the call that waits is `gone`."""
    os.makedirs(LANES, exist_ok=True)
    metas = [(i, lane_meta(i)) for i in range(count)]
    # its own lane first, then lanes already built (longest unused first), then empty ones
    order = sorted(metas, key=lambda m: (m[1].get("key") != key, not m[1].get("used"), m[1].get("used", 0)))
    waited = None
    with Place(first, count) as place:
        while True:
            # A lane that a run before this one waits for is that run's.
            theirs = max(place.ahead(), default=0)
            for i, _ in order:
                f = try_lock(i) if i >= theirs else None
                if f:
                    if waited:
                        say(f"lane {i} free after {time.time() - waited:.0f} s")
                    return i, f
            if waited is None:
                waited = time.time()
                say(f"all {count} lanes are busy: waiting for one")
            elif patience is not None and time.time() - waited >= patience:
                return None
            if gone():
                return None
            contact()
            time.sleep(QUEUE_LOOK_S)


def busy_lanes(count, mine):
    busy = 0
    for i in range(count):
        if i == mine:
            continue
        f = try_lock(i)
        if f:
            f.close()
        else:
            busy += 1
    return busy


def prune(src, listfile):
    """Removes what the caller's worktree no longer has (a deleted or renamed file), then the empty folders: a
    leftover crates/<x>/ without its Cargo.toml would break the workspace's `crates/*` glob."""
    keep = {x for x in open(listfile, "rb").read().decode("utf-8", "surrogateescape").split("\0") if x}
    removed = 0
    for root, dirs, files in os.walk(src):
        rel_root = os.path.relpath(root, src)
        if rel_root == ".":
            dirs[:] = [d for d in dirs if d not in KEEP]
        for name in files + [d for d in dirs if os.path.islink(os.path.join(root, d))]:
            rel = name if rel_root == "." else os.path.join(rel_root, name)
            if rel not in keep:
                os.unlink(os.path.join(root, name))
                removed += 1
    for root, dirs, files in os.walk(src, topdown=False):
        rel_root = os.path.relpath(root, src)
        if rel_root != "." and rel_root.split(os.sep, 1)[0] not in KEEP and not os.listdir(root):
            os.rmdir(root)
    return removed


class SeedLock:
    """Seed folders are rewritten by seed-out, seed-pulled and seed-in (exclusive) and copied into empty lanes
    (shared). With blocking=False, `held` says whether it was had at once."""

    def __init__(self, exclusive, blocking=True):
        self.mode = (fcntl.LOCK_EX if exclusive else fcntl.LOCK_SH) | (0 if blocking else fcntl.LOCK_NB)

    def __enter__(self):
        os.makedirs(STATE, exist_ok=True)
        self.f = open(f"{STATE}/seed.lock", "a")
        try:
            fcntl.flock(self.f, self.mode)
            self.held = True
        except BlockingIOError:
            self.held = False
        return self

    def __exit__(self, *exc):
        self.f.close()
        return False


# ------------------------------------------------------------------------------------------------ disk
def disk():
    """Free bytes (as a run sees them) and the size of the box's disk."""
    st = os.statvfs(HB)
    return st.f_bavail * st.f_frsize, st.f_blocks * st.f_frsize


def size(path, exclude=(), within=None):
    """Bytes on disk under path (a file hard-linked twice in it counted once), 0 when it is not there, or not read
    `within` that many seconds. It reads every folder: minutes for a lane on a slow disk."""
    if not os.path.lexists(path):
        return 0
    try:
        r = subprocess.run(["du", "-sB1", *(f"--exclude={x}" for x in exclude), path], capture_output=True, text=True,
                           check=False, timeout=within)
        return int(r.stdout.split()[0])
    except (IndexError, ValueError, subprocess.TimeoutExpired):
        return 0


def kept_size(path):
    """The bytes written down in `path` by an earlier measure, None when there is none."""
    try:
        return int(read(path) or "")
    except ValueError:
        return None


def keep_size(path, found):
    with contextlib.suppress(OSError):  # a full disk: it is measured again after the next run
        write(path, str(found))


def lane_size(i, within=SIZE_WITHIN_S):
    """What lane i's target holds, as last measured: no run waits for the whole of it to be read again. One never measured
    is read now if `within` seconds are enough, else taken for empty: room is then made for all it may write."""
    target = f"{LANES}/{i}/target"
    if not os.path.isdir(target):
        return 0
    kept = kept_size(f"{LANES}/{i}.size")
    if kept is not None:
        return kept
    return size(target, within=within) if within > 0 else 0


def seed_bytes(folder):
    """What the seed in `folder` holds, read once and written down beside it."""
    known = kept_size(f"{folder}/size")
    if known is None:
        known = size(f"{folder}/target", within=SIZE_WITHIN_S)
        if known:
            keep_size(f"{folder}/size", known)
    return known or SEED_BYTES


def measure_later(*lanes):
    """Has these lanes' targets measured, one after the other, by a program of its own, that outlives this one and lets
    everything else go first."""
    due = []
    for i in lanes:
        try:
            if time.time() - os.path.getmtime(f"{LANES}/{i}.size") < SIZE_HOLDS_S:
                continue
        except OSError:
            pass
        due.append(str(i))
    if not due:
        return
    try:
        subprocess.Popen(["nice", "-n", "19", "ionice", "-c", "3", sys.executable, "-B", os.path.abspath(__file__), "measure", *due],
                         stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    except OSError:
        pass  # the sizes stay the ones before


def measure(i):
    """Writes down what lane i's target holds. One at a time for a lane: a slow one is not joined by the next."""
    with open(f"{LANES}/{i}.measuring", "a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return 0
        found = size(f"{LANES}/{i}/target")
        if found:
            keep_size(f"{LANES}/{i}.size", found)
    return 0


def light_size(target):
    """What pruning a lane's incremental caches and examples would free. Not their own du: cargo hard-links what it
    puts in debug/examples to debug/build, and those blocks stay."""
    return max(0, size(target) - size(target, exclude=("incremental", "debug/examples")))


def lane_dirs():
    """Every lane on the box, those beyond the PC's HANGAR_RBUILD_LANES included (they take disk all the same)."""
    try:
        return sorted(int(n) for n in os.listdir(LANES) if n.isdigit() and os.path.isdir(f"{LANES}/{n}"))
    except OSError:
        return []


def prune_lane(i, whole):
    """Lane i's incremental caches and examples, or its whole target (the next run there starts from the seed).
    The caller holds the lane's lock. Bytes freed."""
    target = f"{LANES}/{i}/target"
    paths = [target] if whole else [p for g in LIGHT for p in glob.glob(f"{target}/{g}")]
    if not paths:
        return 0
    # Seen on the disk's free room, not by reading the target twice; others write meanwhile, so it is a rough figure.
    noted, kept, before = f"{LANES}/{i}.size", kept_size(f"{LANES}/{i}.size"), disk()[0]
    for path in paths:
        shutil.rmtree(path, ignore_errors=True)
    freed = max(0, disk()[0] - before)
    if whole:
        with contextlib.suppress(OSError):
            os.remove(noted)
        return max(freed, kept or 0)
    if kept is not None:
        keep_size(noted, max(0, kept - freed))
    return freed


def seed_out_abandoned():
    """seed-out made over SEED_OUT_STALE_S ago and never taken by the PC (a pull that failed or was cut)."""
    if not os.path.isdir(SEED_OUT):
        return False
    try:
        made = json.loads(read(f"{SEED_OUT}/hb-seed.json", "{}") or "{}").get("created") or os.path.getmtime(SEED_OUT)
    except (ValueError, OSError):
        made = 0
    return time.time() - made > SEED_OUT_STALE_S


def ensure_space(own, min_gb, pct, own_whole=True):
    """At least max(min_gb, pct % of the disk) free before a run (or a seed-out) writes anything. Short of it, frees
    what can be rebuilt, least useful first: an abandoned seed-out, the incremental caches and examples of the idle
    lanes (their lock free; least recently used first), their whole targets, then the caller's own lane `own`
    (whose lock it holds): its caches, then (own_whole) its target. A lane another run holds is never touched.
    One guard at a time (state/disk.lock). Returns what it found and did; `ok` False when still short."""
    os.makedirs(STATE, exist_ok=True)
    with open(f"{STATE}/disk.lock", "a") as guard_lock:
        fcntl.flock(guard_lock, fcntl.LOCK_EX)
        free, total = disk()
        need = max(min_gb * GB, total * pct / 100)
        rep = {"free": free, "total": total, "need": round(need), "pruned": [], "busy": []}
        # Runs that started together from the seed each found room, then filled the disk between them (23 December 2026:
        # a check read as red). So their growth is made room for too, from idle lanes; the run is not refused for it.
        wanted = need + growing(own)
        if free < need and seed_out_abandoned():
            with SeedLock(exclusive=True, blocking=False) as lk:
                if lk.held:
                    before = disk()[0]
                    shutil.rmtree(SEED_OUT, ignore_errors=True)
                    freed = max(0, disk()[0] - before)
                    rep["pruned"].append({"what": "seed-out", "bytes": freed})
        others = sorted((i for i in lane_dirs() if i != own), key=lambda i: (lane_meta(i).get("used") or 0, i))
        ladder = [(i, False) for i in others] + [(i, True) for i in others] + [(own, False)] + ([(own, True)] if own_whole else [])
        for i, whole in ladder:
            if disk()[0] >= (need if i == own else wanted):
                continue
            if i == own:
                freed = prune_lane(i, whole)
            else:
                f = try_lock(i)
                if f is None:
                    if i not in rep["busy"]:
                        rep["busy"].append(i)
                    continue
                try:
                    freed = prune_lane(i, whole)
                finally:
                    f.close()
            if freed:
                rep["pruned"].append({"lane": i, "what": "target" if whole else "incremental", "bytes": freed})
        rep["free_after"] = disk()[0]
        rep["ok"] = rep["free_after"] >= need
    return rep


def growing(own):
    """The bytes the runs going on in the other lanes may still write: each lane up to a built one's size. Lanes nobody
    measured are read within SIZE_WITHIN_S in all; those left are measured in the background, for the next run."""
    more, unread, until = 0, [], time.monotonic() + SIZE_WITHIN_S
    for i in lane_dirs():
        if i == own:
            continue
        f = try_lock(i)
        if f:
            f.close()
        else:
            holds = lane_size(i, until - time.monotonic())
            if not holds and os.path.isdir(f"{LANES}/{i}/target"):
                unread.append(i)
            more += max(0, BUILT_LANE - holds)
    measure_later(*unread)
    return more


class LeastFree:
    """The least free disk seen while the steps run. At the end is too late: what a full disk stopped has given its room
    back by then, and the linker it killed only says "signal 7 [Bus error]"."""

    def __init__(self, every=1.0):
        self.free, self._over = disk()[0], threading.Event()
        self._thread = threading.Thread(target=self._watch, args=(every,), daemon=True)

    def _watch(self, every):
        while not self._over.wait(every):
            self.free = min(self.free, disk()[0])

    def __enter__(self):
        self._thread.start()
        return self

    def __exit__(self, *_):
        self._over.set()
        self._thread.join()
        self.free = min(self.free, disk()[0])


def written(pid):
    """The bytes a program wrote so far, those still in memory included; None when it cannot be told."""
    for line in read(f"/proc/{pid}/io").splitlines():
        if line.startswith("wchar:"):
            return int(line.split()[1])
    return None


def copy_seed(source, target, total, every=1.0):
    """Copies a seed's target to `target`, which is there whole or not at all: a copy that was cut would leave a build
    half a file to trust. -> None, or why it is not there.

    Shared with the seed where the disk can (Btrfs, XFS). Never by hard links: cargo writes into the files it finds
    (fingerprints, what build scripts write), so a build in one lane would change the seed and the other lanes."""
    coming = target + ".coming"
    t0, seen, done = time.time(), [(0.0, 0)], 0
    cp = subprocess.Popen(["cp", "-a", "--reflink=auto", source, coming], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                          stderr=subprocess.PIPE, text=True)
    RUN["copy"] = cp
    slow = None
    try:
        while slow is None:
            try:
                err = cp.communicate(timeout=every)[1]
                break
            except subprocess.TimeoutExpired:
                pass
            t, now = time.time() - t0, written(cp.pid)
            if now is not None:
                done = now
                seen.append((t, done))
                while len(seen) > 2 and t - seen[1][0] >= COPY_SEEN_S:
                    seen.pop(0)
            rate = (done - seen[0][1]) / max(t - seen[0][0], 0.001)
            left = max(0, total - done)
            if t > SEED_WORTH_S or (now is not None and t >= COPY_SEEN_S and left > rate * (SEED_WORTH_S - t)):
                slow = f"{done / GB:.1f} GB of about {total / GB:.1f} in {t:.0f} s, {rate / 1e6:.0f} MB/s now: longer than building them"
    finally:
        if slow is not None:
            cp.kill()
            cp.communicate()
        RUN["copy"] = None
    if slow is None and cp.returncode == 0:
        os.rename(coming, target)
        return None
    shutil.rmtree(coming, ignore_errors=True)
    return slow or err.strip()[-160:] or f"cp: exit {cp.returncode}"


def lane_target(i, rustc):
    """The lane's target dir. An empty one starts from the newest seed built by this rustc: the PC's mirror pushed
    at the box's creation (seed/), or what a lane of this box built (seed-out/, made for the mirror)."""
    target = f"{LANES}/{i}/target"
    tag = f"{LANES}/{i}/rustc.txt"
    if os.path.isdir(target) and read(tag) != rustc:
        say(f"lane {i}: another rustc than its last build, target cleared")
        shutil.rmtree(target, ignore_errors=True)
    shutil.rmtree(target + ".coming", ignore_errors=True)  # a copy that was cut
    if not os.path.isdir(target):
        with contextlib.suppress(OSError):
            os.remove(f"{LANES}/{i}.size")
        with SeedLock(exclusive=False):
            seeds = []
            for folder in (SEED, SEED_OUT):
                try:
                    info = json.loads(read(f"{folder}/hb-seed.json", "{}") or "{}")
                except ValueError:
                    info = {}
                if info.get("rustc") == rustc and os.path.isdir(f"{folder}/target"):
                    seeds.append((info.get("created", 0), folder, info))
            if seeds:
                _, folder, info = max(seeds)
                t0 = time.time()
                failed = copy_seed(f"{folder}/target", target, seed_bytes(folder))
                if failed is None:
                    say(f"lane {i}: dependencies copied from {os.path.basename(folder)} (key {info.get('key')}) in {time.time() - t0:.0f} s")
                else:  # too slow, or a disk filled by other lanes since the guard: cargo meets it too, and the run says so
                    say(f"lane {i}: the seed is not copied ({failed}): cold build")
            else:
                say(f"lane {i}: no seed built by {rustc.splitlines()[0] if rustc else 'this rustc'}: cold build")
        os.makedirs(target, exist_ok=True)
    write(tag, rustc)
    return target


RUN = {"steps": None, "copy": None}  # the Together that runs and the seed being copied, for a signal


def stop_child(signum, _frame):
    """Ends the steps that run with everything they started."""
    if RUN["copy"]:
        RUN["copy"].kill()
    if RUN["steps"]:
        RUN["steps"].stop()
    os._exit(128 + signum)


def stop_with_the_pc():
    """Stops this run when its stdin ends: the call that asked for it is gone (killed, or its connection closed). Only for
    a call that keeps it open to the end ("watch_stdin"): the others close it right after "go"."""
    def watch():
        while True:
            try:
                if not os.read(0, 4096):
                    break
            except OSError:
                break
        say("the call that asked for this run is gone: stopped")
        os.kill(os.getpid(), signal.SIGTERM)

    threading.Thread(target=watch, daemon=True).start()


def run(payload):
    p = json.loads(base64.b64decode(payload))
    contact()
    if os.path.exists(f"{STATE}/retired"):
        emit("RETIRED", {"why": read(f"{STATE}/watchdog.log").strip().splitlines()[-1:]})
        return 75
    for s in (signal.SIGHUP, signal.SIGTERM, signal.SIGINT):
        signal.signal(s, stop_child)
    t0 = time.time()
    got = acquire(int(p["lanes"]), p["key"], p.get("patience"), pc_gone if p.get("watch_stdin") else lambda: False, turn(p))
    if got is None:
        emit("FULL", {"wait_s": round(time.time() - t0, 1)})
        return 75
    i, _lock = got
    wait_s = round(time.time() - t0, 1)
    if "min_free_gb" in p:
        t1 = time.time()
        space = ensure_space(i, float(p["min_free_gb"]), float(p.get("min_free_pct") or 0))
        if time.time() - t1 > SIZE_WITHIN_S:
            say(f"lane {i}: {time.time() - t1:.0f} s to see that the disk has room")
        emit("DISK", {**space, "lane": i})
        if not space["ok"]:
            return 75
    src = f"{LANES}/{i}/src"
    os.makedirs(src, exist_ok=True)
    emit("LANE", {"lane": i, "src": src, "list": f"{LANES}/{i}.files", "wait_s": wait_s})
    if sys.stdin.readline().strip() != "go":
        return 0
    changed = None
    if p.get("affected"):
        try:
            changed = json.loads(sys.stdin.readline() or "null")
        except ValueError:
            changed = None
        if not isinstance(changed, dict):
            changed = {"error": "the PC's list of changed files did not arrive"}
    t1 = time.time()
    removed = prune(src, f"{LANES}/{i}.files")
    os.makedirs(f"{src}/dist-mobile", exist_ok=True)
    rustc = rustc_version()
    target = lane_target(i, rustc)
    prep_s = round(time.time() - t1, 1)
    # One runtime folder per lane: runs share the machine's user, and tests that
    # bind sockets under XDG_RUNTIME_DIR by fixed names (the Codex pane servers)
    # would take each other's in two lanes at once.
    runtime = f"{RUNTIME_DIR}/lane-{i}"
    os.makedirs(runtime, mode=0o700, exist_ok=True)
    env = base_env(p.get("color", "never"))
    env["XDG_RUNTIME_DIR"] = runtime
    env["CARGO_TARGET_DIR"] = target
    if p.get("incremental") in ("0", "1"):
        env["CARGO_INCREMENTAL"] = p["incremental"]
    env.update(threads_env(p))
    to_run, planned = p["steps"], None
    if changed is not None:
        # The run is never refused for what planning could not read: it falls back to the full check.
        cargo_meta = None
        if not changed.get("error"):
            try:
                cargo_meta = metadata(src, env)
            except (OSError, ValueError, subprocess.SubprocessError) as e:
                say(f"cargo metadata: {e}")
        try:
            planned = affected.plan(p["steps"], changed, cargo_meta, src)
        except Exception as e:  # a planner's bug costs time (the full check), never a verdict on the wrong crates
            why = f"planning failed ({e!r})"
            planned = {"mode": "full", "steps": p["steps"], "packages": [], "total": 0, "why": why,
                       "lines": [f"full check: {why}"]}
        for line in planned["lines"]:
            say(line)
        emit("PLAN", {k: planned[k] for k in ("mode", "packages", "total", "why")})
        to_run = planned["steps"]
    if p.get("watch_stdin"):
        stop_with_the_pc()

    def spawn(step):
        e = {**env, **step.get("env", {})}
        for name in step.get("unset", []):
            e.pop(name, None)
        if flaky.is_test_step(step["argv"]):
            e.update(tests_env(p, step))
        return {"cwd": src, "env": e, "stdin": subprocess.DEVNULL, "start_new_session": True}

    # a target that failed under the check's load runs once more, alone, before its step says red (flaky.py)
    RUN["steps"] = together.Together(to_run, spawn, say, bool(p.get("keep_going")), contact)
    with LeastFree() as least:
        steps, code = RUN["steps"].run()
    contact()
    meta = {"key": p["key"], "worktree": p.get("worktree", ""), "used": time.time(), "kind": p.get("kind", ""),
            # only a whole-workspace test run leaves every dependency built: what a new lane's seed is taken from
            "tested": (planned is None or planned["mode"] == "full") and any(s["name"] == "test" for s in steps),
            "seed_key": seed_key(rustc, src),
            "rustc": rustc.splitlines()[0] if rustc else ""}
    if not trim.begin(f"{LANES}/{i}", _lock, f"{STATE}/trim.log"):  # it has the lane measured once it is lighter
        measure_later(i)
    free = disk()[0]
    try:
        write(f"{LANES}/{i}.json", json.dumps(meta))
    except OSError:
        pass  # a full disk: the lane is still the least recently used one, which is what its next pruning wants
    emit("EXIT", {"code": code, "lane": i, "removed": removed, "prep_s": prep_s, "steps": steps, "tested": meta["tested"],
                  "busy": busy_lanes(int(p["lanes"]), i), "seed_key": meta["seed_key"], "rustc": meta["rustc"],
                  "free": free, "disk_full": code != 0 and least.free < DISK_FULL, "least_free": least.free})
    return code


def metadata(src, env):
    """The workspace's crates (`cargo metadata --no-deps`), as cargo prints them."""
    r = subprocess.run(["cargo", "metadata", "--no-deps", "--format-version", "1", "--offline"], cwd=src, env=env,
                       capture_output=True, text=True, timeout=120)
    if r.returncode != 0:
        raise ValueError(r.stderr.strip()[-400:] or f"exit {r.returncode}")
    return json.loads(r.stdout)


def members(src, env):
    try:
        data = metadata(src, env)
    except (ValueError, OSError, subprocess.SubprocessError) as e:
        raise SystemExit(f"cargo metadata: {e}")
    pkgs = {pkg["name"] for pkg in data["packages"]}
    targets = {t["name"].replace("-", "_") for pkg in data["packages"] for t in pkg["targets"]}
    return pkgs, targets


def seed_out(lane, min_gb=20, pct=15):
    """The lane's dependency artifacts, without the workspace's own crates (they change with every commit) nor the
    incremental caches: what swatinem/rust-cache keeps in the CI. rsync --delete keeps seed-out in step. The disk
    guard runs first, as before a build: the copy is several GB."""
    i = int(lane)
    contact()
    f = try_lock(i)
    while f is None:
        time.sleep(2)
        contact()
        f = try_lock(i)
    space = ensure_space(i, float(min_gb), float(pct), own_whole=False)
    if not space["ok"]:
        f.close()
        emit("DISK", space)
        raise SystemExit(f"seed-out: the disk is short ({space['free_after'] / GB:.1f} GB free, {space['need'] / GB:.1f} GB kept) "
                         f"and lanes {space['busy']} are busy: no copy made")
    src, target = f"{LANES}/{i}/src", f"{LANES}/{i}/target"
    env = base_env()
    pkgs, targets = members(src, env)
    # cargo's build-dir layout since Rust 1.100: debug/build/<package>/<hash>/{fingerprint,out,run} holds a unit's
    # artifacts, fingerprint and build-script run; the older one (deps/, .fingerprint/, build/<package>-<hash>/)
    # is filtered the same way in case a toolchain still writes it.
    rules = ["- /debug/incremental/", "- /debug/examples/"]
    rules += [f"- /debug/build/{n}/" for n in sorted(pkgs)] + [f"- /debug/build/{n}-*" for n in sorted(pkgs)]
    rules += [f"- /debug/.fingerprint/{n}-*" for n in sorted(pkgs)]
    rules += [f"- /debug/deps/{t}-*" for t in sorted(targets)] + [f"- /debug/deps/lib{t}-*" for t in sorted(targets)]
    rules += ["- /debug/build/*/*/incremental/", "+ /debug/", "+ /debug/deps/***", "+ /debug/build/***",
              "+ /debug/.fingerprint/***", "+ /.rustc_info.json", "+ /CACHEDIR.TAG", "- *"]
    with open(f"{STATE}/seed-rules", "w") as rf:
        rf.write("\n".join(rules) + "\n")
    t0 = time.time()
    rustc = rustc_version()
    info = {"key": seed_key(rustc, src), "rustc": rustc, "lane_target": target, "created": time.time(),
            "worktree": lane_meta(i).get("worktree", "")}
    with SeedLock(exclusive=True):
        os.makedirs(f"{SEED_OUT}/target", exist_ok=True)
        if os.path.exists(f"{SEED_OUT}/hb-seed.json"):
            os.remove(f"{SEED_OUT}/hb-seed.json")
        with contextlib.suppress(OSError):
            os.remove(f"{SEED_OUT}/size")
        subprocess.run(["rsync", "-a", "--delete", "--delete-excluded", f"--filter=merge {STATE}/seed-rules",
                        target + "/", f"{SEED_OUT}/target/"], check=True)
        write(f"{SEED_OUT}/hb-seed.json", json.dumps(info))
    f.close()
    du = subprocess.run(["du", "-sb", f"{SEED_OUT}/target", f"{CARGO_HOME}/registry/cache", f"{CARGO_HOME}/registry/index"],
                        capture_output=True, text=True).stdout.split()
    if du:
        keep_size(f"{SEED_OUT}/size", du[0])
    info.update(copy_s=round(time.time() - t0, 1), target_bytes=int(du[0]) if du else 0,
                registry_bytes=sum(int(x) for x in du[2::2]) if du else 0, disk=space)
    emit("SEED", info)
    return 0


def seed_pulled(created):
    """The PC's mirror now holds seed-out: it becomes /root/hb/seed, what this box's empty lanes start from, in place
    of the older seed (the mirror pushed at the creation, or a previous seed-out). One copy on the disk, not two.
    Left alone if seed-out was remade since (another pull)."""
    with SeedLock(exclusive=True):
        try:
            info = json.loads(read(f"{SEED_OUT}/hb-seed.json", "{}") or "{}")
        except ValueError:
            info = {}
        if not info or abs(float(info.get("created", 0)) - float(created)) > 0.01:
            emit("PULLED", {"promoted": False, "why": "seed-out is not the one pulled"})
            return 0
        freed = size(SEED)
        shutil.rmtree(SEED, ignore_errors=True)
        os.rename(SEED_OUT, SEED)
    free, total = disk()
    emit("PULLED", {"promoted": True, "freed": freed, "seed": size(SEED), "free": free, "total": total})
    return 0


def disk_report():
    """For `rbuild status`: free disk, and what each lane and seed holds. Not a contact for the watchdog."""
    free, total = disk()
    lanes = {}
    for i in lane_dirs():
        f = try_lock(i)
        if f:
            f.close()
        meta = lane_meta(i)
        target = f"{LANES}/{i}/target"
        lanes[i] = {"bytes": size(target), "light": light_size(target), "busy": f is None, "used": meta.get("used"),
                    "worktree": meta.get("worktree", "")}
    emit("DISK", {"free": free, "total": total, "lanes": lanes, "seed": size(SEED), "seed_out": size(SEED_OUT),
                  "registry": size(f"{CARGO_HOME}/registry")})
    return 0


def seed_in():
    """The PC pushed its mirror to /root/hb/seed-in (target/ and hb-seed.json; the registry went straight to
    /root/.cargo/registry): it becomes /root/hb/seed, what empty lanes start from."""
    if not os.path.isfile(f"{SEED_IN}/hb-seed.json"):
        raise SystemExit("seed-in: no hb-seed.json")
    with SeedLock(exclusive=True):
        shutil.rmtree(SEED, ignore_errors=True)
        os.rename(SEED_IN, SEED)
    info = json.loads(read(f"{SEED}/hb-seed.json"))
    emit("SEEDED", {"key": info.get("key"), "same_rustc": info.get("rustc") == rustc_version()})
    return 0


def hello(idle_min):
    os.makedirs(STATE, exist_ok=True)
    write(f"{STATE}/idle-min", str(int(idle_min)))
    contact()
    st = os.statvfs("/root")
    mem = 0
    for line in open("/proc/meminfo"):
        if line.startswith("MemTotal:"):
            mem = int(line.split()[1]) // 1048576
    lanes = {}
    for name in sorted(os.listdir(LANES)) if os.path.isdir(LANES) else []:
        if name.endswith(".json"):
            lanes[name[:-5]] = lane_meta(name[:-5])
    emit("HELLO", {"retired": os.path.exists(f"{STATE}/retired"), "nproc": os.cpu_count(), "mem_gb": mem,
                   "free_gb": round(st.f_bavail * st.f_frsize / 2 ** 30, 1), "rustc": rustc_version().splitlines()[:1],
                   "lanes": lanes, "seed": json.loads(read(f"{SEED}/hb-seed.json", "{}") or "{}").get("key"),
                   "watchdog": subprocess.run(["pgrep", "-f", "/root/hb/bin/watchdog.sh"], capture_output=True).returncode == 0})
    return 0


def main():
    cmd, args = sys.argv[1], sys.argv[2:]
    if cmd == "run":
        return run(args[0])
    if cmd == "hello":
        return hello(args[0] if args else 60)
    if cmd == "seed-out":
        return seed_out(*args[:3])
    if cmd == "seed-pulled":
        return seed_pulled(args[0])
    if cmd == "seed-in":
        return seed_in()
    if cmd == "measure":
        for lane in args:
            measure(int(lane))
        return 0
    if cmd == "disk":
        return disk_report()
    if cmd == "old-tools":
        return old_tools()
    raise SystemExit(f"remote.py: unknown command {cmd}")


if __name__ == "__main__":
    sys.exit(main())
