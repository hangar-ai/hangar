"""What a build machine's lanes hold for nothing (the box's side). A lane builds one worktree after the other, and each leaves
its programs: on 31 December 2026 five lanes held 150 to 170 GB each, two thirds of it for nothing.

    trim.py --show [--lane N]...     the list and the gain; deletes nothing
    trim.py [--lane N]...            deletes, in the lanes nobody uses (remote.py does it by itself after a run: after())

Two things go:

- **What cargo would build again anyway**: a unit (`<profile>/build/<crate>/<hash>`) one of whose sources changed since it was
  built, or is gone; one that stands on such a unit; one that was never finished (after an hour). The sources of a lane never get an older date
  back (they are sent without their times), so such a unit is never good again. It costs the next run nothing.
- **Other people's crates that no build used for a day** (KEEP_S). What uses them is read at each trimming and written down in
  `lanes/<n>.used`; one never seen counts as used now.

What is made for people to download (`dist`, `setup`) also waits for a day. Anything that is not understood stays. The seed, the
toolchains and all that is not a unit are not looked at.

The lane's lock is held while its units are moved aside, not while they are deleted. Python 3.8 syntax (the box's).
"""
import collections
import contextlib
import fcntl
import glob
import json
import os
import shutil
import subprocess
import sys
import time

LANES = os.path.join(os.environ.get("HB_ROOT", "/root/hb"), "lanes")
KEEP_S = 24 * 3600
# What was never finished is left alone this long.
UNFINISHED_S = 3600
# A lane is trimmed after a run at most this often: when no run waits for a lane, and when one does (it waits 4 to 28 s more).
EVERY_S, EVERY_WAITED_S = 1800, 3600
DOWNLOADS = ("dist", "setup")


class Unit:
    def __init__(self, path):
        self.path = path
        self.crate, self.profile = path.split("/")[-2], path.split("/")[-4]
        self.why, self.deps, self.prints, self.date, self.ours = None, [], [], 0, False


def read(path):
    try:
        with open(path, encoding="utf-8", errors="replace") as f:
            return f.read()
    except OSError:
        return ""


def names(path):
    try:
        return os.listdir(path)
    except OSError:
        return []


def sources(dep_info, src):
    """The files rustc read for a unit: the first line of its `.d`, whose paths are relative to the workspace."""
    line = next((line for line in read(dep_info).split("\n") if ": " in line and not line.startswith("#")), "")
    paths = [p.replace("\0", " ") for p in line.partition(": ")[2].replace("\\ ", "\0").split()]
    return [os.path.join(src, p) for p in paths]


class Dates:
    """When each file last changed, None once it is gone, asked once."""

    def __init__(self):
        self.known = {}

    def of(self, path):
        if path not in self.known:
            try:
                self.known[path] = os.stat(path).st_mtime
            except OSError:
                self.known[path] = None
        return self.known[path]


def unit(path, src, dates):
    u, marks = Unit(path), path + "/fingerprint"
    u.date = max((dates.of(d) or 0 for d in (path, marks, path + "/out")), default=0)
    began = dates.of(marks + "/invoked.timestamp")
    described = [n[:-5] for n in names(marks) if n.endswith(".json")]
    if not described:
        u.why = "never finished"
    for name in described:
        try:
            told = json.loads(read("{}/{}.json".format(marks, name)))
            u.deps += [dep[3] for dep in told["deps"]]
            u.prints.append(int.from_bytes(bytes.fromhex(read(marks + "/" + name).strip() or "no"), "little"))
        except (ValueError, KeyError, IndexError, TypeError):
            u.why = "never finished"  # cargo empties it as it begins and writes it once the unit is built
    for name in names(path + "/out"):
        if not name.endswith(".d"):
            continue
        for source in sources("{}/out/{}".format(path, name), src):
            u.ours = u.ours or source.startswith(src + "/")
            date = dates.of(source)
            if began and not u.why and (date is None or date > began):
                u.why = "a source " + ("is gone" if date is None else "changed")
    return u


def roots(target):
    """Each target folder of a lane (its own, and those the checks of other systems keep in it) with its units' folders."""
    found = collections.defaultdict(list)
    for base in glob.glob(target + "/*/build") + glob.glob(target + "/*/*/build") + glob.glob(target + "/*/*/*/build") \
            + glob.glob(target + "/*/*/*/*/build"):
        parts = base[len(target) + 1:-len("/build")].split("/")
        if "build" in parts or parts[0].startswith("."):
            continue
        root = os.path.dirname(base)
        while root != target and not os.path.exists(root + "/.rustc_info.json"):
            root = os.path.dirname(root)
        found[root].append(base)
    return {root: sorted(set(bases)) for root, bases in found.items()}


def look(lane, used, now):
    """-> (the units to delete, {a crate of others': when a build last used it}, how many units stay)."""
    src, dates, gone, kept, seen = lane + "/src", Dates(), [], 0, {}
    for _root, bases in sorted(roots(lane + "/target").items()):
        units = [unit(path, src, dates) for base in bases for path in glob.glob(base + "/*/*") if os.path.isdir(path)]
        by_print = {p: u for u in units for p in u.prints}
        users = collections.defaultdict(list)
        for u in units:
            for dep in u.deps:
                if dep in by_print:
                    users[by_print[dep].path].append(u)
                elif not u.why:
                    u.why = "what it stands on is gone"
        stale = [u for u in units if u.why]
        while stale:
            for user in users[stale.pop().path]:
                if not user.why:
                    user.why = "what it stands on is built again"
                    stale.append(user)
        # A crate of others' was used when one of ours that stands on it was built, and is by one still good.
        when = {u.path: (u.date if u.why else now) for u in units if u.ours}
        todo = [u for u in units if u.ours]
        while todo:
            u = todo.pop()
            for dep in u.deps:
                on = by_print.get(dep)
                if on and when.get(on.path, 0) < when[u.path]:
                    when[on.path] = when[u.path]
                    todo.append(on)
        for u in units:
            last = max(u.date, when.get(u.path, 0), used.get(u.path, now))
            if u.why and u.profile in DOWNLOADS and now - u.date < KEEP_S:
                u.why = None
            if u.why == "never finished" and now - u.date < UNFINISHED_S:
                u.why = None
            if not u.why and not u.ours and now - last > KEEP_S:
                u.why = "not used for a day"
            if u.why:
                gone.append(u)
            else:
                kept += 1
                if not u.ours:
                    seen[u.path] = last
    return gone, seen, kept


def linked(paths):
    """The files cargo links from these units to where people look for them (`debug/hangar-ai`, `debug/examples/…`)."""
    inodes, folders = set(), {path.rsplit("/build/", 1)[0] for path in paths}
    for path in paths:
        for name in names(path + "/out"):
            with contextlib.suppress(OSError):
                st = os.lstat("{}/out/{}".format(path, name))
                if st.st_nlink > 1:
                    inodes.add(st.st_ino)
    out = []
    for folder in [f for base in folders for f in (base, base + "/examples")]:
        for name in names(folder):
            path = folder + "/" + name
            with contextlib.suppress(OSError):
                if os.path.isfile(path) and os.lstat(path).st_ino in inodes:
                    out.append(path)
    return out


def weigh(paths):
    """Bytes on the disk, a file linked twice counted once."""
    seen, total = set(), 0
    for top in paths:
        for path in [top] if os.path.isfile(top) else (os.path.join(r, f) for r, _, fs in os.walk(top) for f in fs):
            with contextlib.suppress(OSError):
                st = os.lstat(path)
                if st.st_ino not in seen:
                    total += st.st_blocks * 512
                    if st.st_nlink > 1:
                        seen.add(st.st_ino)
    return total


def ledger(lane):
    try:
        return {path: float(when) for path, when in json.loads(read(lane + ".used") or "{}").items()}
    except (ValueError, AttributeError, TypeError):
        return {}


def show(lane):
    gone, _, kept = look(lane, ledger(lane), time.time())
    groups = collections.defaultdict(list)
    for u in gone:
        groups[u.why, u.path[len(lane) + 8:].split("/build/")[0]].append(u.path)
    lines = [(weigh(paths), len(paths), why, where) for (why, where), paths in groups.items()]
    whole = weigh([u.path for u in gone] + linked([u.path for u in gone]))
    print("lane {}: {:.1f} GB to give back, {} units of {}".format(os.path.basename(lane), whole / 1e9, len(gone), len(gone) + kept))
    for size, count, why, where in sorted(lines, reverse=True):
        if size > 5e7:
            print("  {:6.1f} GB {:5} units  {:36} {}".format(size / 1e9, count, where, why))


def sweep(lane):
    """What an earlier trimming moved aside: its deletion was cut, or is this one's."""
    for old in glob.glob(lane + "/target/.old-*"):
        shutil.rmtree(old, ignore_errors=True)


def trim(lane, lock):
    """Under the lane's `lock`, that it gives back as soon as the units are aside: what they are named by."""
    began = now = time.time()
    try:
        gone, seen, kept = look(lane, ledger(lane), now)
        paths = [u.path for u in gone]
        aside = "{}/target/.old-{}".format(lane, os.getpid())
        os.makedirs(aside, exist_ok=True)
        moved = 0
        for path in linked(paths) + paths:
            with contextlib.suppress(OSError):
                os.rename(path, "{}/{}".format(aside, moved))
                moved += 1
        with open(lane + ".used", "w", encoding="utf-8") as f:
            json.dump(seen, f)
    finally:
        lock.close()
    held, free = time.time() - began, shutil.disk_usage(lane).free
    sweep(lane)
    print("{} lane {}: {} units gone, {} kept, {:.0f} GB back, lane kept {:.1f} s".format(
        time.strftime("%H:%M:%S"), os.path.basename(lane), len(paths), kept, (shutil.disk_usage(lane).free - free) / 1e9, held), flush=True)


def after(lane, fd):
    """After a run of the lane, whose lock it was handed (`fd`): nobody takes the lane in between. Then its size is read again."""
    try:
        trim(lane, os.fdopen(fd, "a"))
    finally:
        remote = os.path.join(os.path.dirname(os.path.abspath(__file__)), "remote.py")
        subprocess.call([sys.executable, "-B", remote, "measure", os.path.basename(lane)])


def begin(lane, lock, log):
    """Has the lane trimmed by a program of its own, that outlives the run and takes over its `lock`. False when it was a moment
    ago, or cannot be."""
    try:
        waited = any(not name.startswith(".") for name in names(os.path.dirname(lane) + "/queue"))
        if time.time() - os.path.getmtime(lane + ".used") < (EVERY_WAITED_S if waited else EVERY_S):
            return False
    except OSError:
        pass  # never yet
    try:
        with open(log, "a") as out:
            subprocess.Popen(["nice", "-n", "10", sys.executable, "-B", os.path.abspath(__file__), "after", lane, str(lock.fileno())],
                             pass_fds=[lock.fileno()], stdin=subprocess.DEVNULL, stdout=out, stderr=out, start_new_session=True)
    except OSError:
        return False
    return True


def main(args):
    if args[:1] == ["after"]:
        return after(args[1], int(args[2]))
    asked = [args[n + 1] for n, a in enumerate(args[:-1]) if a == "--lane"]
    for number in asked or sorted(n for n in names(LANES) if n.isdigit()):
        lane = "{}/{}".format(LANES, number)
        if "--show" in args:
            show(lane)
            continue
        lock = open(lane + ".lock", "a")
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            lock.close()
            print("lane {}: in use, left alone".format(number), flush=True)
            continue
        trim(lane, lock)


if __name__ == "__main__":
    main(sys.argv[1:])
