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

**As soon as each is built** (HANGAR_TESTS_AS_BUILT=1, the check's own step): a program does not wait for the rest of the build.
See AsBuilt and Early, at the end of this file.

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
import contextlib
import datetime
import json
import os
import queue
import re
import select
import shutil
import signal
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
# The tests known to fail while a machine is busy (~/.local/state/hangar-rbuild/flaky.jsonl, 8 to 31 December 2026): of a program
# started as soon as it is built, they run only once nothing compiles any more. {cargo's selector: their modules, () for all}.
AT_THE_END = {
    "-p hangar-app --bin hangar-ai": (),
    "-p hangar-box --lib": (),
    "-p hangar-cloud-api --lib": (),
    "-p hangar-core --lib": (
        "agent::antigravity_plugin::tests", "agent::opencode_attach::tests", "delivery::review_antigravity::tests",
        "delivery::review_opencode::tests", "delivery::tests::train", "install::cli_updates::local::tests", "opencode_api::client_tests",
        "pty::kept::tests", "remote::apps::tests", "remote::peer::driver::tests", "remote::proxy::tests", "sessions::opencode::tests"),
    "-p hangar-engine --lib": ("control::receipts::tests", "host::stream::tests", "host::tests", "state::store::tests"),
    "-p hangar-gpui-app --lib": (),
    "-p hangar-gpui-settings --lib": ("tests::found",),
    "-p hangar-harness --lib": ("provider::cli_adapter::tests",),
    "-p hangar-harness --test cli": (),
    "-p hangar-keeper --test keeper": (),
    "-p hangar-node --test node": (),
    "-p hangar-update --lib": (),
}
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
# The crates whose programs may not start now (Built.hold), in the step's folder.
HELD = "held.json"
# What cargo gave each program the last time, in the step's folder (AsBuilt).
KNOWN = "known.json"
# This file's own variables: no program is given them.
OURS = ("HANGAR_TESTS_AT_ONCE", "HANGAR_TEST_TIMES", "HANGAR_TEST_QUIET_S", "HANGAR_TESTS_AS_BUILT")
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
    step = built(argv, say, on_proc, **kw)
    return step.run(say, on_proc, **kw) if step.result is None else step.result


def built(argv, say, on_proc=None, **kw):
    """The step's build: a Built, whose programs are still to run, or whose `result` is there when nothing is left to do."""
    try:
        return side_by_side(argv, on_proc, **kw)
    except Unsure as e:
        if str(e):
            say("the test programs run one after the other, as cargo does: {}".format(e))
    return Built(cargos_way(argv, say, on_proc, **kw))


def cargos_way(argv, say, on_proc=None, **kw):
    """run_test_step, build and programs together, as cargo does them."""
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


def side_by_side(argv, on_proc=None, **kw):
    """The step's Built, for several programs at a time. Unsure before any program has run, when it cannot."""
    env = kw.get("env") or os.environ
    cwd = os.path.realpath(kw.get("cwd") or ".")
    options = argv[:argv.index("--")] if "--" in argv else argv
    if any(a.partition("=")[0] in CARGOS_OWN for a in options) or env.get("HANGAR_TESTS_AT_ONCE") == "1":
        raise Unsure()
    if not os.path.exists("/proc/self/environ") or env.get("RUSTDOC"):
        raise Unsure("it is not a Linux machine with cargo's own rustdoc")
    folder = os.path.join(os.path.join(cwd, env.get("CARGO_TARGET_DIR") or "target"), "test-programs")
    flags, fail_fast = built_with(options), "--no-fail-fast" not in options
    as_built = env.get("HANGAR_TESTS_AS_BUILT") == "1" and not fail_fast and "--" not in argv
    early = AsBuilt(folder, flags, on_proc, **kw) if as_built else None
    ready = False
    try:
        code, headers, artifacts, ran = build(argv, folder, early.with_cargo if early else on_proc, early and early.built, **kw)
        if ran:
            raise ValueError("cargo ran them itself")
        if code != 0:
            return Built((code, [], []))  # nothing cargo starts can fail here: the build did, and it said why
        programs = noted(folder, headers, artifacts, cwd)
        if artifacts and not programs:
            raise ValueError("it built tests and started none")
        ready = bool(programs)
    except (OSError, ValueError, KeyError, IndexError) as e:
        raise Unsure("cargo's programs could not be listed: {}".format(e if type(e) is ValueError else repr(e)))
    finally:
        if early and not ready:
            early.stop()
    if not programs:
        return Built((0, [], []))
    for p in programs:
        p["timed"] = " ".join([p["target"]] + flags)
    if early:
        early.learn(programs)
    return Built(None, programs, folder, fail_fast, early)


class Built:
    """A `cargo test` step whose programs are built. `result`: run_test_step's, when none is to run."""

    def __init__(self, result, programs=(), folder=None, fail_fast=False, early=None):
        self.result, self.programs, self.folder, self.fail_fast, self.early = result, programs, folder, fail_fast, early
        self.held, self.beside = [], False  # beside: other steps compile while its programs run

    def of(self, crates):
        """Whether some of its programs are these crates' own."""
        return any(package(p) in crates for p in self.programs)

    def only(self, crates):
        return all(package(p) in crates for p in self.programs)

    def hold(self, crates):
        """The programs of these crates do not start while this lasts: read before each one."""
        if self.folder:  # always: a run that was killed left its own there
            write_json(os.path.join(self.folder, HELD), crates)
        self.held = crates

    def run(self, say, on_proc=None, by_itself=contextlib.nullcontext, **kw):
        """Runs them: as run_test_step. `by_itself`: what makes the second run of the ones that failed theirs alone."""
        results = self.early.finish(self.programs, self.beside, on_proc, **kw) if self.early else None
        if results is None:
            results = run_programs(self.programs, self.folder, self.fail_fast, False, on_proc, self.beside, **kw)
        return verdict(results, self.programs, self.folder, self.fail_fast, say, on_proc, by_itself, **kw)


def package(p):
    """Its crate: a target is `-p <crate> <selector>`."""
    return (p["target"].split() + ["", ""])[1]


def verdict(results, programs, folder, fail_fast, say, on_proc, by_itself, **kw):
    """What the programs' results say of the step, once those that failed ran again alone: as run_test_step."""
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

    with by_itself():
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


def build(argv, folder, on_proc, built_one=None, **kw):
    """Cargo's own run of the step, whose programs are only noted: (its code, its `Running` and `Doc-tests` lines, {program:
    (kind, name)}, whether one ran and failed all the same). All else it says goes on as it comes.
    `built_one(path)`: told of each program once it is there."""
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
                    path = os.path.realpath(said["executable"])
                    artifacts[path] = (said["target"]["kind"][0], said["target"]["name"])
                    if built_one:
                        built_one(path)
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
        programs.append({"kind": kind, "cwd": where, "argv": args, "env": without_ours(env)})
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


def without_ours(env):
    return {name: value for name, value in env.items() if name not in OURS}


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


def run_programs(programs, folder, fail_fast, alone, on_proc, beside=False, **kw):
    """Runs them by this file in a process of its own, so that what stops a step stops them all: [{"target", "code", "tests"}],
    in the order they were given, a program run in parts once for each. `alone`: one after the other, as they are."""
    plan, done, mine = (os.path.join(folder, name) for name in ("plan.json", "done.json", "flaky.py"))
    try:
        if os.path.exists(done):
            os.remove(done)
        with open(plan, "w", encoding="utf-8") as f:
            json.dump({"programs": programs, "fail_fast": fail_fast, "alone": alone, "beside": beside}, f)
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
    return results_in(done)


def results_in(done):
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
# What the compilers of the steps beside a run may still take of the memory (hangar-core's take 5 to 7 GB).
COMPILERS = 7 << 30
# The tests of one program that run at once beside other programs: this share of the processors, where libtest takes them all.
THREADS_SHARE = 4


def at_once(beside=False):
    asked = os.environ.get("HANGAR_TESTS_AT_ONCE", "")
    if asked.isdigit() and int(asked):
        return int(asked)
    return max(1, min(processors() // PROCESSORS_EACH, (memory_left() - (COMPILERS if beside else 0)) // MEMORY_EACH))


def runs_here(proc="/proc"):
    """How many runs are at their test programs on this machine: the lanes share it. Each has a folder of its own."""
    folders = set()
    for pid in filter(str.isdigit, os.listdir(proc)):
        try:
            with open(os.path.join(proc, pid, "cmdline"), "rb") as f:
                words = f.read().split(b"\0")
        except OSError:
            continue
        if words[1:2] == [b"-B"] and words[3:4] in ([b"programs"], [b"early"]) and words[2].endswith((b"/flaky.py", b"/early.py")):
            folders.add(words[4])
    return max(1, len(folders))


class Programs:
    """The programs of a plan, run several at a time in this process's group."""

    def __init__(self, folder, plan=None):
        if plan is None:
            with open(os.path.join(folder, "plan.json"), encoding="utf-8") as f:
                plan = json.load(f)
        self.folder, self.programs, self.fail_fast, self.alone = folder, plan["programs"], plan["fail_fast"], plan["alone"]
        self.beside = plan.get("beside", False)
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
        lanes = 1 if self.alone or self.live else at_once(self.beside)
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
            self.announce(order, alone)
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

    def announce(self, order, alone):
        split = sorted({"{} in {} parts".format(p["target"], p["parts"]) for p in order if "parts" in p})
        note("{} test programs, {} at a time{}{}".format(
            len({p["target"] for p in order}), self.lanes, "; " + ", ".join(split) if split else "",
            "; by themselves after them: " + ", ".join(p["target"] for p in alone) if alone else ""))

    def tell(self, _p, *parts):
        """What is said of a program that ended."""
        say_out(*parts)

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
                held = self.held()
                at = next((k for k, p in enumerate(queue) if package(p) not in held), None)
                p = None if at is None else queue.pop(at)
            if p is None:
                time.sleep(SHARE_S)
                continue
            try:
                self.one(p, n)
            except Exception as e:  # a full disk, say: it did not run, or nobody knows how it went
                self.lost(p, repr(e))

    def held(self):
        """The crates whose programs wait: what is compiled beside this run is theirs (Built.hold)."""
        try:
            with open(os.path.join(self.folder, HELD), encoding="utf-8") as f:
                return json.load(f)
        except (OSError, ValueError):
            return []

    def lost(self, p, why):
        """A program without a verdict is red: it runs again, alone, as any red one."""
        with self.lock:
            self.tell(p, p["header"], "\n[rbuild-box] could not be run: {}\n".format(why), failure(p, 101))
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
            self.tell(p, *((end,) if self.live else (header, said, end)))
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


def in_parts(p, took, lanes, late=()):
    """The program as it is, or its parts when it takes long: each a share of its modules. `took`: its last time, if any.
    `late`: the modules kept for a part of their own, said "late"."""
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
    apart = [module for module in sorted(modules) if any(module == m or module.startswith(m + "::") for m in late)]
    kept = [name for module in apart for name in modules.pop(module)]
    shares = [[] for _ in range(min(count, len(modules)))]
    for module in sorted(modules.values(), key=len, reverse=True):
        min(shares, key=len).extend(module)
    if kept:
        shares.append(kept)
    if len(shares) < 2:
        return [p]
    return [{**p, "argv": p["argv"] + ["--exact"] + share, "tests": len(share), "part": n + 1, "parts": len(shares),
             **({"late": True} if share is kept else {})} for n, share in enumerate(shares)]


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


# ------------------------------------------------------------------------------------------------ each as soon as it is built
class AsBuilt:
    """The step's side of the programs that start while cargo still builds the others (Early is the process that runs them).

    Cargo tells what it starts, and with which environment, only once all is built. So what it gave each program is kept
    (KNOWN), and given again to the same file, whose name changes with its version, its features and the compiler. Nothing is
    taken on trust: once all is built, cargo's own notes are compared, and a program that ran with anything else runs again.
    One that is not known yet, and the doc tests, wait for the end of the build, as before."""

    def __init__(self, folder, flags, on_proc, **kw):
        self.folder, self.flags, self.on_proc, self.kw = folder, flags, on_proc or (lambda *procs: None), kw
        self.base = without_ours(kw.get("env") or os.environ)
        self.cargo = self.proc = None
        self.pumps, self.to, self.broken = [], None, False
        try:
            with open(os.path.join(folder, KNOWN), encoding="utf-8") as f:
                self.known = json.load(f)
        except (OSError, ValueError):
            self.known = {}

    def with_cargo(self, proc):
        """Cargo's process, then None at its end: what runs of the step is told as one."""
        self.cargo = proc
        self.on_proc(*(p for p in (self.cargo, self.proc) if p))

    def built(self, path):
        """A program is there: it may start, when cargo's words for it are known."""
        k = self.known.get(path)
        if self.broken or not k:
            return
        env = {name: value for name, value in self.base.items() if name not in k["unset"]}
        p = {"kind": "program", "cwd": k["cwd"], "argv": [path], "env": {**env, **k["set"]}, "header": k["header"], "target": k["target"],
             "timed": " ".join([k["target"]] + self.flags)}
        try:
            if not self.proc:
                self.start()
            self.send(p)
        except (OSError, ValueError) as e:
            self.broken = True
            note("no test program starts before the end of the build: {!r}".format(e))

    def start(self):
        mine, done = os.path.join(self.folder, "early.py"), os.path.join(self.folder, "done.json")
        for old in (done, os.path.join(self.folder, HELD)):  # a run that was killed left its own there
            if os.path.exists(old):
                os.remove(old)
        with open(mine, "w", encoding="utf-8") as f:
            f.write(SOURCE)
        # A group of its own, to be stopped whole. It ends by itself when its stdin does (this process was killed).
        self.proc = subprocess.Popen([sys.executable, "-B", mine, "early", self.folder], **{
            **self.kw, "stdin": subprocess.PIPE, "stdout": subprocess.PIPE, "stderr": subprocess.PIPE, "start_new_session": True})
        self.pumps = [threading.Thread(target=self.pump, args=(getattr(self.proc, name), name), daemon=True)
                      for name in ("stdout", "stderr")]
        for t in self.pumps:
            t.start()
        self.with_cargo(self.cargo)

    def send(self, what):
        self.proc.stdin.write(json.dumps(what).encode() + b"\n")
        self.proc.stdin.flush()

    def pump(self, pipe, name):
        """What it says, to where the step's own words go just then (finish)."""
        for raw in iter(pipe.readline, b""):
            to = (self.to or {}).get(name)
            if to is None:
                pass_on(getattr(sys, name), raw)
                continue
            try:
                while raw:
                    raw = raw[os.write(to, raw):]
            except OSError:
                pass

    def learn(self, programs):
        """Keeps what cargo gave each program, for the next build of the same file."""
        known = {path: k for path, k in self.known.items() if os.path.exists(path)}
        for p in programs:
            if p["kind"] == "program" and len(p["argv"]) == 1:
                known[os.path.realpath(p["argv"][0])] = {
                    "target": p["target"], "header": p["header"], "cwd": p["cwd"],
                    "set": {name: value for name, value in p["env"].items() if self.base.get(name) != value},
                    "unset": [name for name in self.base if name not in p["env"]]}
        try:
            write_json(os.path.join(self.folder, KNOWN), known)
        except OSError as e:  # the next run waits for the end of its build
            note("what cargo gives the test programs could not be kept: {!r}".format(e))

    def finish(self, programs, beside, on_proc, **kw):
        """All is built: the others run, in the same process. As run_programs; None when they are still all to run."""
        if not self.proc:
            return None
        self.to = {name: kw[name] for name in ("stdout", "stderr") if kw.get(name) is not None}
        (on_proc or (lambda *procs: None))(self.proc)
        try:
            if self.broken:
                raise OSError("it was given up")
            self.send({"programs": programs, "beside": beside})
            self.proc.stdin.close()
        except (OSError, ValueError):
            self.stop()
            note("the test programs start again, all of them: what ran them during the build is gone")
            return None
        self.proc.wait()
        self.close()
        if on_proc:
            on_proc(None)
        return results_in(os.path.join(self.folder, "done.json"))

    def close(self):
        for t in self.pumps:
            t.join()

    def stop(self):
        """Nothing of it is wanted any more: the build failed, or cargo runs the programs itself."""
        if not self.proc:
            return
        with contextlib.suppress(ProcessLookupError, PermissionError):
            os.killpg(self.proc.pid, signal.SIGKILL)
        self.proc.wait()
        with contextlib.suppress(OSError):
            self.proc.stdin.close()
        self.close()
        self.proc = None
        self.with_cargo(None)


class Early(Programs):
    """The programs of a step whose build goes on: one JSON line each on stdin as they are built, then a line with all of them.

    - Until then as many run as there would be places for, and one only starts when it leaves the compilers their memory
      (COMPILERS). The tests of AT_THE_END wait, for the step beside too when it compiles (HELD). So do, until cargo is done, the
      crates whose tests run cargo themselves: a lane never compiles twice at once.
    - Then all that is left runs, as Programs does.
    - What they say is kept until cargo's own notes were compared."""

    def __init__(self, folder):
        super().__init__(folder, {"programs": [], "fail_fast": False, "alone": False})
        self.live, self.building, self.todo, self.going, self.kept, self.count = False, True, [], 0, {}, 0
        self.changed = threading.Condition(self.lock)  # a place that waits looks again
        self.parts, self.cargos = {}, {}  # {target: (the program, its parts)}; {folder of a crate: whether its tests run cargo}
        self.places = self.lanes = at_once()
        self.threads = max(4, processors() // THREADS_SHARE) if self.lanes > 1 else 0

    def run(self):
        came, last = queue.Queue(), None
        threading.Thread(target=self.read, args=(came,), daemon=True).start()
        workers = [threading.Thread(target=self.work_early, args=(n,), daemon=True) for n in range(self.places)]
        for w in workers:
            w.start()
        while last is None:
            said = came.get()
            if said is None:  # nobody waits for these any more
                os.killpg(0, signal.SIGKILL)
            if "programs" in said:
                last = said
            else:
                self.add(said)
        t0 = time.time()
        alone = self.all_built(last)
        for w in workers:
            w.join()
        self.work(alone, 0)
        for p in self.programs:
            if p["n"] not in self.results:
                self.lost(p, "no result")
        self.close([self.results[p["n"]] for p in self.programs], time.time() - t0)

    @staticmethod
    def read(came):
        """Read at once, whatever is being done here: cargo's own output waits behind this pipe."""
        for raw in iter(sys.stdin.buffer.readline, b""):
            came.put(json.loads(raw))
        came.put(None)

    def numbered(self, parts):
        for p in parts:
            p["n"], self.count = self.count, self.count + 1
        return parts

    def add(self, p):
        """A program just built. One that has nothing to run yet comes with all of them."""
        if p["target"] in ALONE or AT_THE_END.get(p["target"]) == () or self.runs_cargo(p):
            return
        parts = self.split(p, self.places)
        if all(part.get("late") for part in parts):
            return
        with self.lock:
            self.parts[p["target"]] = (p, self.numbered(parts))
            self.todo = sorted(self.todo + parts, key=self.weight, reverse=True)
            self.changed.notify_all()

    def split(self, p, places):
        """Its parts, those of AT_THE_END said "late"."""
        if p["target"] in ALONE:
            return [p]
        modules = AT_THE_END.get(p["target"])
        parts = in_parts(p, self.times.get(timed(p)), places, modules or ())
        return [{**part, "late": True} for part in parts] if modules == () or modules and len(parts) == 1 else parts

    def runs_cargo(self, p):
        """Whether a test of its crate starts cargo ($CARGO)."""
        folder = p["env"].get("CARGO_MANIFEST_DIR", "")
        if folder not in self.cargos:
            self.cargos[folder] = any(b'"CARGO"' in contents(os.path.join(where, name)) for where, _, names in os.walk(folder)
                                      for name in names if name.endswith(".rs"))
        return self.cargos[folder]

    def all_built(self, last):
        """Cargo's own list: the programs that are left join those that wait. Returns those that run by themselves."""
        same = ("argv", "cwd", "env", "header", "target")
        rest, again, ran = [], [], {}
        for p in last["programs"]:
            was, parts = self.parts.get(p["target"], (None, []))
            if was and all(was[k] == p[k] for k in same):
                ran[p["target"]] = parts
            else:
                rest.append(p)
                if was:
                    again.append(p["target"])
        self.beside = last["beside"]
        places = min(self.places, at_once(self.beside) + self.going)
        with concurrent.futures.ThreadPoolExecutor(places) as pool:
            for p, parts in zip(rest, pool.map(lambda p: self.split(p, places), rest)):
                ran[p["target"]] = self.numbered(parts)
        with self.lock:
            before = [p for parts in ran.values() for p in parts if p["n"] in self.results]
            self.programs = [part for p in last["programs"] for part in ran[p["target"]]]
            waiting = {p["n"] for p in self.todo}
            mine = {p["n"] for p in self.programs}
            fresh = [part for p in rest for part in ran[p["target"]]]
            alone = [p for p in fresh if p["target"] in ALONE]
            self.todo = sorted([p for p in self.programs if p["n"] in waiting] + [p for p in fresh if p["target"] not in ALONE],
                               key=self.weight, reverse=True)
            self.lanes = places
            self.announce(self.programs, alone)
            note("{} of them ran while the others were built, {:.0f} s of tests{}".format(
                len({p["target"] for p in before}), sum(self.results[p["n"]]["s"] for p in before),
                "; again, as cargo starts them otherwise than the last time: " + ", ".join(again) if again else ""))
            self.building = False
            for n in sorted(self.kept):
                if n in mine:
                    say_out(*self.kept[n])
            self.changed.notify_all()
        return alone

    def tell(self, p, *parts):
        if self.building:
            self.kept[p["n"]] = parts
        elif any(p is mine for mine in self.programs):
            say_out(*parts)

    def room(self):
        """While cargo builds: whether one more program leaves the compilers their memory. One that runs may not have taken its own yet."""
        if os.environ.get("HANGAR_TESTS_AT_ONCE", "").isdigit():
            return True
        return memory_left() >= COMPILERS + MEMORY_EACH * (self.going + 1)

    def next(self, n):
        """What place `n` runs now: a program, None when it is over, False when it waits."""
        shared = n < self.share()
        with self.lock:
            if not self.building and not self.todo:
                return None
            held = () if self.building else self.held()
            if not shared or n >= self.lanes or self.building and not self.room():
                return False
            for k, p in enumerate(self.todo):
                if not (p.get("late") and (self.building or held)) and package(p) not in held:
                    self.going += 1
                    return self.todo.pop(k)
        return False

    def work_early(self, n):
        while True:
            p = self.next(n)
            if p is None:
                return
            if not p:
                with self.changed:
                    self.changed.wait(SHARE_S)
                continue
            try:
                self.one(p, n)
            except Exception as e:  # as Programs.work
                self.lost(p, repr(e))
            finally:
                with self.lock:
                    self.going -= 1
                    self.changed.notify_all()


def contents(path):
    try:
        with open(path, "rb") as f:
            return f.read()
    except OSError:
        return b""


if __name__ == "__main__" and sys.argv[1:2] == ["programs"]:
    Programs(sys.argv[2]).run()
if __name__ == "__main__" and sys.argv[1:2] == ["early"]:
    Early(sys.argv[2]).run()
