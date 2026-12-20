"""A test step whose target failed under the check's load runs that target once more, alone (the box's side).

On the box, a `cargo test` step of the check runs many targets, while other lanes build and test on the same machine:
a test with a fixed delay fails there, then passes alone. Cargo's last lines name the targets that failed
(`error: 1 target failed:` and one `-p hangar-app --bin hangar-ai` per target); this reads them, runs each of them once
more by itself (the step's own command narrowed to that target, nothing else running on the lane, the same
`-- <libtest arguments>`), and the step passes when every target passes the second time. The tests that failed the
first time (libtest's `failures:` list) are named as flaky, and remote.py sends them to the PC's log.

Never more than one extra run per target. A step that is not `cargo test`, a build that failed (no target list, or an
`error: could not compile`), or a target that fails twice stays red, with the second run's output last.

No machine and no cargo needed: python3 -B -m unittest discover -s scripts/remote/tests. Python 3.8 syntax (the box's).
"""
import datetime
import json
import os
import re
import subprocess
import sys
import threading

ANSI = re.compile(r"\x1b\[[0-9;?]*[ -/]*[@-~]")
TARGETS_FAILED = re.compile(r"^error: \d+ targets? failed:\s*$")
TARGET_ITEM = re.compile(r"^\s+`([^`]+)`\s*$")
RERUN = re.compile(r"to rerun pass `([^`]+)`")
FAILURES = re.compile(r"^failures:\s*$")
NAME = re.compile(r"^    (\S.*?)\s*$")
BUILD_FAILED = re.compile(r"^error: could not compile|^error: failed to (compile|run custom build)|^error: linking with")
PACKAGE = ("-p", "--package")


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
    code, out, err = tee(argv, on_proc, **kw)
    if code == 0:
        return 0, [], []
    targets = failed_targets(err)
    if not targets or build_failed(err) or build_failed(out):
        return code, [], []
    names = failing_tests(out, err, targets)
    flaky, again, last = [], [], code
    for target in targets:
        say("{}: failed in the check; running it once more, alone".format(target))
        rc, _, _ = tee(rerun_argv(argv, target), on_proc, **kw)
        if rc == 0:
            flaky.append({"target": target, "tests": names.get(target, [])})
        else:
            again.append(target)
            last = rc
    if again:
        say("failed twice, alone too: {}".format(", ".join(again)))
        for f in flaky:
            say(flaky_line(f["target"], f["tests"]))
        return last, flaky, again
    for f in flaky:
        say(flaky_line(f["target"], f["tests"]))
    return 0, flaky, []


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
