"""Tests of a `cargo test` step whose programs run several at a time (vm/flaky.py): a fake `cargo` that starts its `runner` and
its `rustdoc` as cargo does, and programs that are small scripts.

    python3 -B -m unittest discover -s scripts/remote/tests
"""
import contextlib
import json
import os
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

sys.dont_write_bytecode = True
VM = Path(__file__).resolve().parents[1] / "vm"
sys.path.insert(0, str(VM))
os.environ.pop("HANGAR_TEST_TIMES", None)  # a build machine's own file: these programs are not its
import flaky  # noqa: E402

# Its programs are listed in programs.json: [package, kind, name, script]. As cargo: the `Running` line on stderr, then the
# program through the runner, in its crate's folder, with its crate's variables.
CARGO = r'''#!/usr/bin/env python3
import json, os, re, subprocess, sys
args = sys.argv[1:]
with open("calls", "a") as f:
    f.write(json.dumps(args) + "\n")
said = " ".join(args)
runner, rustdoc = re.search(r'runner="([^"]+)"', said), re.search(r'rustdoc="([^"]+)"', said)
tail = args[args.index("--") + 1:] if "--" in args else []
if os.path.exists("broken"):
    sys.exit("error: could not compile `a` (lib test) due to 1 previous error")
print("   Compiling a v0.1.0", file=sys.stderr, flush=True)
tail = [a for a in args[1:] if a == "one"] + tail  # a filter goes to every program
programs, red = json.load(open("programs.json")), []
if "-p" in args:
    programs = [p for p in programs if " ".join(args).find("-p %s %s" % (p[0], p[4])) >= 0]
if runner:
    for package, kind, name, script, _ in programs:
        if kind != "doc":
            print(json.dumps({"reason": "compiler-artifact", "executable": os.path.abspath(script), "profile": {"test": True},
                              "target": {"kind": [kind], "name": name}}), flush=True)
for package, kind, name, script, target in programs:
    env = dict(os.environ, CARGO_PKG_NAME=package, CARGO_MANIFEST_DIR=os.path.abspath(package), ODD="two\nlines = here")
    if kind == "doc":
        print("   Doc-tests " + name, file=sys.stderr, flush=True)
        argv = [rustdoc.group(1) if rustdoc else "rustdoc", "--crate-name", name.replace("-", "_"), "--test", "src/lib.rs"]
        argv += ["--test-runtool", runner.group(1)] if runner else []
        argv += [word for a in tail for word in ("--test-args", a)]
        where = "."
    else:
        print("     Running unittests %s (%s)" % (name, script), file=sys.stderr, flush=True)
        argv, where = ([runner.group(1)] if runner and not os.path.exists("no-runner") else []) + [os.path.abspath(script), *tail], package
    if subprocess.run(argv, cwd=where, env=env).returncode:
        print("error: test failed, to rerun pass `-p %s %s`" % (package, target), file=sys.stderr, flush=True)
        red.append("-p %s %s" % (package, target))
if red:
    print("error: %d targets failed:\n%s" % (len(red), "\n".join("    `%s`" % r for r in red)), file=sys.stderr)
    sys.exit(101)
'''
STEP = '''
import json, sys
sys.dont_write_bytecode = True
sys.path.insert(0, sys.argv[1])
import flaky
flaky.ALONE = {}
said = []
result = flaky.run_test_step(json.loads(sys.argv[2]), said.append)
with open("result", "w") as f:
    json.dump([result, said], f)
'''
OK = 'echo "running 1 test"; echo "test {0} ... ok"; echo; echo "test result: ok. 1 passed; 0 failed"; '
RED = ('echo "running 1 test"; echo "test {0} ... FAILED"; printf "\\nfailures:\\n\\n---- {0} stdout ----\\nboom\\n\\nfailures:\\n    {0}\\n\\n"; '
       'echo "test result: FAILED. 0 passed; 1 failed"; exit 101')
SELECT = {"lib": "--lib", "bin": "--bin {}", "test": "--test {}", "doc": "--doc"}


@unittest.skipUnless(sys.platform == "linux", "the box is a Linux machine")
class Step(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.dir = Path(folder.name).resolve()
        for name in ("bin", "a", "b", "out", "run", "ran", "home/.cache/shared"):
            (self.dir / name).mkdir(parents=True)
        self.script("bin/cargo", CARGO)
        self.programs = []

    def script(self, name, text):
        path = self.dir / name
        path.write_text(text)
        path.chmod(0o755)
        return name

    def program(self, package, kind, name, body, tests=("m::only",)):
        """`body`, a shell script that lists `tests`; each run of it adds a line to ran/<package>-<kind>-<name>."""
        listed = "".join(f"{test}: test\\n" for test in tests)
        ran = self.dir / "ran" / f"{package}-{kind}-{name}"
        text = f'#!/bin/sh\n[ "$1" = --list ] && {{ printf "{listed}"; exit 0; }}\necho "$PWD|$CARGO_MANIFEST_DIR|$XDG_RUNTIME_DIR|$HOME|$ODD|$*" >> "{ran}"\n{body}\n'
        where = self.script("bin/rustdoc" if kind == "doc" else f"out/{package}-{kind}-{name}", text)
        self.programs.append([package, kind, name, where, SELECT[kind].format(name)])

    def times(self, package, kind, name):
        try:
            return (self.dir / "ran" / f"{package}-{kind}-{name}").read_text().count("lines = here|")
        except OSError:
            return 0

    def step(self, *args, **env):
        (self.dir / "programs.json").write_text(json.dumps(self.programs))
        argv = ["cargo", "test", *(args or ("--workspace", "--no-fail-fast"))]
        env = {**{k: v for k, v in os.environ.items() if k != "RUSTDOC"}, "PATH": f"{self.dir}/bin:{os.environ['PATH']}",
               "XDG_RUNTIME_DIR": str(self.dir / "run"), "HOME": str(self.dir / "home"), "CARGO_TARGET_DIR": str(self.dir / "target"), "HANGAR_TESTS_AT_ONCE": "4", **env}
        self.shown = subprocess.run([sys.executable, "-c", STEP, str(VM), json.dumps(argv)], cwd=self.dir, env=env, text=True, timeout=60,
                                    stdout=subprocess.PIPE, stderr=subprocess.STDOUT).stdout
        (code, found, again), said = json.loads((self.dir / "result").read_text())
        return code, found, again, said

    def calls(self):
        return len((self.dir / "calls").read_text().splitlines())

    def test_each_program_runs_once_as_cargo_would_have_run_it(self):
        self.program("a", "lib", "a", OK.format("unit"))
        self.program("a", "bin", "a-tool", OK.format("tool"))
        self.program("b", "test", "it", OK.format("it"))
        self.program("b", "doc", "b-b", OK.format("doc"))
        code, found, again, said = self.step("--workspace", "--no-fail-fast", "--", "--exact", "a b")
        self.assertEqual((code, found, again, said, self.calls()), (0, [], [], [], 1))
        for package, kind, name, *_ in self.programs:
            self.assertEqual(self.times(package, kind, name), 1, name)
        unit = (self.dir / "ran/a-lib-a").read_text()
        self.assertTrue(unit.startswith(f"{self.dir}/a|{self.dir}/a|{self.dir}/run/p"), unit)
        self.assertIn(f"|{self.dir}/run/h", unit)
        self.assertTrue(unit.endswith("|two\nlines = here|--exact a b\n"), unit)
        self.assertIn("|--crate-name b_b --test src/lib.rs --test-args --exact --test-args a b\n", (self.dir / "ran/b-doc-b-b").read_text())
        self.assertEqual(self.shown.count("test result: ok."), 4)

    def test_they_run_at_the_same_time_each_with_its_own_home_and_folder_for_sockets_and_its_output_whole(self):
        meet = 'touch "{0}/here-$$"; for i in $(seq 200); do [ $(ls {0} | grep -c here-) -ge 3 ] && break; sleep 0.05; done; '.format(self.dir)
        for name in ("one", "two", "three"):
            self.program("a", "test", name, f'echo "{name} starts"; [ -d "$XDG_RUNTIME_DIR" ] || exit 1; [ -e "$HOME/.cache/shared" ] || exit 1; {meet} [ $i -lt 200 ] || exit 1; '
                                            f'echo "{name} warns" >&2; echo "{name} ends"')
        self.assertEqual(self.step()[0], 0)
        for which in (2, 3):  # the runtime folder, the home
            folders = {(self.dir / f"ran/a-test-{n}").read_text().split("|")[which] for n in ("one", "two", "three")}
            self.assertEqual(len(folders), 3)
        self.assertEqual(os.listdir(self.dir / "run"), [])
        for name in ("one", "two", "three"):
            self.assertIn(f"     Running unittests {name} (out/a-test-{name})\n{name} starts\n{name} warns\n{name} ends\n", self.shown)

    def test_beside_others_a_program_has_a_share_of_the_threads_and_alone_all_of_them(self):
        body = f'echo "${{RUST_TEST_THREADS:-all}}" >> {self.dir}/threads; [ $(wc -l < {self.dir}/threads) -gt 2 ]'
        self.program("a", "lib", "a", body)
        self.program("a", "test", "it", body)
        code, found, _, _ = self.step(HANGAR_TESTS_AT_ONCE="2")
        first, second, *again = (self.dir / "threads").read_text().split()
        self.assertEqual((first, second), (str(max(4, flaky.processors() // flaky.THREADS_SHARE)),) * 2)
        self.assertEqual((again, code, len(found)), (["all", "all"], 0, 2))

    def test_a_red_program_of_each_kind_is_red_under_cargos_name_for_it(self):
        for package, kind, name in (("a", "lib", "a"), ("a", "bin", "tool"), ("b", "test", "it"), ("b", "doc", "b")):
            with self.subTest(kind):
                self.programs = []
                self.program(package, kind, name, RED.format("x::boom"))
                self.program("a", "test", "fine", OK.format("fine"))
                code, found, again, said = self.step()
                target = f"-p {package} {SELECT[kind].format(name)}"
                self.assertEqual((code, found, again), (101, [], [target]))
                self.assertEqual(self.times(package, kind, name), 2, "once more, never twice")
                self.assertIn(f"failed, to rerun pass `{target}`\n", self.shown)
                self.assertIn(f"error: 1 target failed:\n    `{target}`\n", self.shown)
                self.assertEqual(said[-1], f"failed twice, alone too: {target}")
                for run in (self.dir / "ran").iterdir():
                    run.unlink()

    def test_a_program_that_passes_alone_is_flaky_and_the_step_green(self):
        self.program("a", "lib", "a", f'if [ ! -e {self.dir}/again ]; then touch {self.dir}/again; {RED.format("x::slow")}; fi; {OK.format("x::slow")}')
        self.program("a", "test", "fine", OK.format("fine"))
        code, found, again, said = self.step()
        self.assertEqual((code, found, again), (0, [{"target": "-p a --lib", "tests": ["x::slow"]}], []))
        self.assertEqual(said, ["-p a --lib: failed in the check; running it once more, alone", "flaky under load: -p a --lib — x::slow"])
        self.assertEqual((self.times("a", "test", "fine"), self.calls()), (1, 1), "nothing else runs again, nor builds")

    def test_one_that_will_not_end_is_stopped_named_and_not_run_again(self):
        long = "has been running for over 60 seconds"
        self.program("a", "lib", "a", f'echo "test m::slow {long}"; echo "test m::stuck {long}"; echo "test m::slow ... ok"; exec sleep 60')
        self.program("b", "lib", "b", OK.format("b"))
        t0 = time.time()
        code, found, again, said = self.step(HANGAR_TEST_QUIET_S="1")
        self.assertLess(time.time() - t0, 30)
        self.assertEqual((code, found, again), (101, [], ["-p a --lib"]))
        self.assertEqual((self.times("a", "lib", "a"), self.times("b", "lib", "b")), (1, 1))
        self.assertIn("stopped: it said nothing for 1 s. Not ended: m::stuck\n", self.shown)
        self.assertEqual(said, ["stopped, and not run again: -p a --lib"])

    def test_the_only_program_of_a_step_is_stopped_too(self):
        self.program("a", "lib", "a", "exec sleep 60")
        code, _, again, _ = self.step("-p", "a", "--lib", "--no-fail-fast", HANGAR_TEST_QUIET_S="1")
        self.assertEqual((code, again, self.times("a", "lib", "a")), (101, ["-p a --lib"], 1))

    def test_one_that_goes_on_talking_is_left_to_its_end(self):
        self.program("a", "lib", "a", "for i in 1 2 3 4 5 6; do echo $i; sleep 0.4; done; " + OK.format("a"))
        self.assertEqual(self.step(HANGAR_TEST_QUIET_S="1")[0], 0)

    def test_a_program_that_crashes_says_how(self):
        self.program("a", "lib", "a", "kill -SEGV $$")
        self.program("a", "test", "fine", OK.format("fine"))
        code, _, again, _ = self.step()
        self.assertEqual((code, again), (101, ["-p a --lib"]), "cargo's code")
        self.assertIn("(signal: 11)", self.shown)
        self.assertEqual(self.step("--workspace")[0], 101)

    def test_the_only_program_of_a_step_has_its_flaky_tests_named_too(self):
        self.program("a", "lib", "a", f'if [ ! -e {self.dir}/again ]; then touch {self.dir}/again; {RED.format("x::slow")}; fi; {OK.format("x::slow")}')
        code, found, again, said = self.step()
        self.assertEqual((code, found, again), (0, [{"target": "-p a --lib", "tests": ["x::slow"]}], []))
        self.assertEqual(said[-1], "flaky under load: -p a --lib — x::slow")
        self.assertEqual((self.shown.count("test x::slow ... FAILED"), self.shown.count("test x::slow ... ok")), (1, 1), "shown once each")

    def test_a_test_that_opens_its_error_output_again_loses_nothing_of_it(self):
        self.program("a", "lib", "a", 'echo before; echo "from a child" > /dev/stderr; echo after')
        self.program("a", "test", "fine", OK.format("fine"))
        self.assertEqual(self.step()[0], 0)
        self.assertIn("(out/a-lib-a)\nbefore\nfrom a child\nafter\n", self.shown)

    def test_an_output_without_its_last_end_of_line_leaves_the_next_line_whole(self):
        for name in ("one", "two"):
            self.program("a", "test", name, "printf 'no end'")
        self.assertEqual(self.step()[0], 0)
        self.assertEqual(self.shown.count("\n     Running unittests ") + self.shown.startswith("     Running"), 2, self.shown)
        self.assertEqual(self.shown.count("no end\n"), 2, self.shown)

    def test_tests_built_and_none_started_is_not_green_by_itself(self):
        self.script("bin/cargo", CARGO.replace("for package, kind, name, script, target in programs:", "for package, kind, name, script, target in [] if runner else programs:"))
        self.program("a", "lib", "a", OK.format("x"))
        code, _, _, said = self.step()
        self.assertEqual((code, self.times("a", "lib", "a"), self.calls()), (0, 1, 2))
        self.assertIn("one after the other, as cargo does: cargo's programs could not be listed: it built tests and started none", said[0])

    def test_times_that_cannot_be_kept_leave_a_green_step_green(self):
        self.program("a", "lib", "a", OK.format("x"))
        self.program("a", "test", "fine", OK.format("fine"))
        self.assertEqual(self.step(HANGAR_TEST_TIMES=str(self.dir / "no/such/folder")), (0, [], [], []))
        self.assertIn("[rbuild-box] the times of the test programs could not be kept: FileNotFoundError", self.shown)

    def test_programs_that_cannot_be_started_are_red_with_the_reason(self):
        self.program("a", "lib", "a", OK.format("x"))
        with self.patched("            json.dump({\"programs\": programs, ", "            raise OSError(28, 'No space left')\n            json.dump({\"programs\": programs, "):
            self.assertEqual(self.step(), (101, [], [], []))
        self.assertIn("[rbuild-box] the test programs could not be started: OSError(28, 'No space left')", self.shown)
        self.assertEqual(self.times("a", "lib", "a"), 0)

    def test_without_no_fail_fast_nothing_starts_after_a_red_one(self):
        self.program("a", "lib", "a", RED.format("x"))
        self.program("a", "test", "later", OK.format("later"))
        self.program("a", "test", "last", OK.format("last"))
        (self.dir / "target/test-programs").mkdir(parents=True)
        (self.dir / "target/test-programs/times.json").write_text('{"-p a --lib": 9, "-p a --test later": 5, "-p a --test last": 1}')
        code, found, again, said = self.step("--workspace", HANGAR_TESTS_AT_ONCE="2", FAKE="")
        self.assertEqual((code, found, again, said), (101, [], [], []))
        self.assertEqual(self.times("a", "lib", "a"), 1)
        self.assertNotIn("targets failed", self.shown)

    def test_a_build_that_fails_is_red_at_once(self):
        self.program("a", "lib", "a", OK.format("x"))
        (self.dir / "broken").touch()
        self.assertEqual(self.step()[:3], (1, [], []))
        self.assertEqual((self.times("a", "lib", "a"), self.calls()), (0, 1))
        self.assertIn("error: could not compile `a`", self.shown)

    def test_programs_that_were_not_noted_run_cargos_way_and_it_is_said(self):
        self.program("a", "lib", "a", OK.format("x"))
        (self.dir / "no-runner").touch()
        code, found, again, said = self.step()
        self.assertEqual((code, found, again, self.calls()), (0, [], [], 2))
        self.assertEqual(said, ["the test programs run one after the other, as cargo does: cargo's programs could not be listed: "
                                "cargo ran 1 programs, 0 were noted"])

    def test_a_red_one_that_cargo_ran_itself_stays_red(self):
        self.program("a", "lib", "a", RED.format("x"))
        (self.dir / "no-runner").touch()
        code, _, again, said = self.step()
        self.assertEqual((code, again), (101, ["-p a --lib"]))
        self.assertIn("cargo ran them itself", said[0])

    def test_a_step_that_is_not_only_build_and_run_is_left_to_cargo(self):
        self.program("a", "lib", "a", OK.format("x"))
        self.assertEqual(self.step("--workspace", "-q"), (0, [], [], []))
        self.assertNotIn("runner", (self.dir / "calls").read_text())

    LONG = """
[ $# -gt 0 ] && shift; {red}
echo "test result: ok. ${{1:+$#}} passed; 0 failed; 0 ignored; 0 measured; 0 filtered out" """

    def long_one(self, red=""):
        """A program of four tests in three modules, which took 65 s the last time."""
        self.program("a", "lib", "a", self.LONG.format(red=red), ("one::a", "one::b", "two::c", "three::d"))
        self.program("a", "test", "fine", OK.format("fine"))
        times = self.dir / "times.json"
        times.write_text('{"-p a --lib": 65, "-p b --lib": 7}')
        return times

    def parts(self):
        return sorted(line.partition("|--exact ")[2] for line in (self.dir / "ran/a-lib-a").read_text().splitlines() if "--exact" in line)

    def test_a_long_program_runs_in_parts_that_keep_a_module_together_and_run_every_test_once(self):
        times = self.long_one()
        self.assertEqual(self.step(HANGAR_TEST_TIMES=str(times)), (0, [], [], []))
        self.assertEqual(self.parts(), ["one::a one::b", "three::d", "two::c"])
        self.assertIn("     Running unittests a (out/a-lib-a) part 1 of 3\n", self.shown)
        self.assertIn("2 test programs, 4 at a time; -p a --lib in 3 parts", self.shown)
        taken = json.loads(times.read_text())
        self.assertLess(taken["-p a --lib"], 30)
        self.assertEqual(taken["-p b --lib"], 7, "the times of other lanes' programs stay")

    def test_a_test_that_starts_its_own_program_again_does_not_count_twice(self):
        times = self.long_one('echo "test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 3 filtered out"')
        self.assertEqual(self.step(HANGAR_TEST_TIMES=str(times)), (0, [], [], []))

    def test_a_program_never_timed_is_long_when_it_has_many_tests(self):
        p = {"kind": "program", "target": "-p a --lib", "argv": ["a"], "cwd": ".", "env": {}}
        for count, parts in ((100, 1), (1200, 3), (100_000, flaky.PARTS)):
            said = "".join(f"m{n % 20}::t{n}: test\n" for n in range(count)).encode()
            with mock.patch.object(flaky.subprocess, "run", lambda *a, **kw: subprocess.CompletedProcess(a, 0, said)):
                got = flaky.in_parts(p, None, 15)
            self.assertEqual(len(got), parts)
            if parts > 1:
                self.assertEqual(sum(part["tests"] for part in got), count)
                self.assertEqual(len({name for part in got for name in part["argv"][2:]}), count)

    def test_a_red_part_is_named_as_its_program_and_runs_again_alone(self):
        times = self.long_one('case "$*" in *two::c*) ' + RED.format("two::c") + " ;; esac")
        code, found, again, _ = self.step(HANGAR_TEST_TIMES=str(times))
        self.assertEqual((code, found, again), (101, [], ["-p a --lib"]))
        self.assertEqual(self.parts(), ["one::a one::b", "three::d", "two::c", "two::c"])
        self.assertIn("error: 1 target failed:\n    `-p a --lib`\n", self.shown)

    def test_a_part_that_ran_fewer_tests_than_asked_is_not_green(self):
        times = self.long_one('[ "$1" = one::a ] && shift 2 && set -- "$@" x x x x x')
        code, _, _, said = self.step(HANGAR_TEST_TIMES=str(times))
        self.assertIn("[rbuild-box] 2 tests were asked of this part, 5 ran", self.shown)
        self.assertNotEqual(code, 0)
        self.assertEqual(said[-1], "failed twice, alone too: -p a --lib")

    def patched(self, old, new):
        """The step runs with this file's scripts, `old` replaced by `new`."""
        vm, text = self.dir / "vm", (VM / "flaky.py").read_text()
        self.assertEqual(text.count(old), 1)
        vm.mkdir()
        (vm / "flaky.py").write_text(text.replace(old, new))
        return mock.patch.object(sys.modules[__name__], "VM", vm)

    def test_a_part_that_could_not_be_started_is_red_though_the_others_passed(self):
        times, start = self.long_one(), "    def one(self, p, n):\n"
        with self.patched(start, start + '        if "two::c" in p["argv"]:\n            raise OSError("disk full")\n'):
            code, found, again, _ = self.step(HANGAR_TEST_TIMES=str(times))
        self.assertEqual((code, found, again), (101, [], ["-p a --lib"]))
        self.assertIn("[rbuild-box] could not be run: OSError('disk full')", self.shown)

    def test_a_part_that_could_not_be_started_once_runs_alone_before_the_step_is_green(self):
        times, start = self.long_one(), "    def one(self, p, n):\n"
        with self.patched(start, start + '        if "two::c" in p["argv"] and not self.alone:\n            raise OSError("disk full")\n'):
            code, found, _, _ = self.step(HANGAR_TEST_TIMES=str(times))
        self.assertEqual((code, [f["target"] for f in found]), (0, ["-p a --lib"]))
        self.assertEqual(self.parts(), ["one::a one::b", "three::d", "two::c"])

    def test_a_part_without_a_result_is_red(self):
        times, start = self.long_one(), "    def one(self, p, n):\n"
        with self.patched(start, start + '        if "two::c" in p["argv"]:\n            return\n'):
            code, _, again, _ = self.step(HANGAR_TEST_TIMES=str(times))
        self.assertEqual((code, again), (101, ["-p a --lib"]))

    def test_a_filtered_or_a_red_run_leaves_the_programs_times_as_they_were(self):
        times = self.long_one()
        self.program("a", "doc", "a", OK.format("doc"))
        before = {**json.loads(times.read_text()), "-p a --doc": 30}
        times.write_text(json.dumps(before))
        for args in (("one",), ("--", "--exact", "one::a"), ("--", "--ignored")):
            self.assertEqual(self.step("--workspace", "--no-fail-fast", *args, HANGAR_TEST_TIMES=str(times))[0], 0)
            self.assertEqual(json.loads(times.read_text()), before, args)
        self.assertEqual(self.step("--workspace", "--no-fail-fast", "--no-default-features", HANGAR_TEST_TIMES=str(times))[0], 0)
        taken = json.loads(times.read_text())
        self.assertEqual({k: taken[k] for k in before}, before)
        self.assertIn("-p a --lib --no-default-features", taken)
        self.programs.clear()
        times = self.long_one("exit 101")
        self.step(HANGAR_TEST_TIMES=str(times))
        self.assertEqual(json.loads(times.read_text())["-p a --lib"], 65)

    def test_scripts_replaced_while_cargo_builds_change_nothing(self):
        vm = self.dir / "vm"
        vm.mkdir()
        (vm / "flaky.py").write_text((VM / "flaky.py").read_text())
        self.script("bin/cargo", CARGO.replace("args = sys.argv[1:]\n", f"args = sys.argv[1:]\nopen('{vm}/flaky.py', 'w').close()\n", 1))
        self.program("a", "lib", "a", OK.format("x"))
        with mock.patch.object(sys.modules[__name__], "VM", vm):
            self.assertEqual(self.step(), (0, [], [], []))
        self.assertEqual((self.times("a", "lib", "a"), (vm / "flaky.py").read_text()), (1, ""))

    def test_the_program_that_runs_them_killed_is_never_green(self):
        self.program("a", "lib", "a", "kill -KILL $PPID; sleep 0.2")
        self.program("a", "test", "fine", OK.format("fine"))
        self.assertEqual(self.step()[0], 101)


class Started(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.dir = Path(folder.name)

    def run_it(self, script, show=False):
        return flaky.started({"argv": ["sh", "-c", script], "cwd": str(self.dir)}, dict(os.environ), show)

    def test_what_it_says_goes_on_as_it_comes_even_without_an_end_of_line(self):
        shown = []

        def pass_on(_stream, raw):
            shown.append(raw)
            if b"half" in b"".join(shown):
                (self.dir / "seen").touch()

        with mock.patch.object(flaky, "pass_on", pass_on):  # it goes on only once its half line was shown
            code, said, _, _ = self.run_it("printf half; for i in $(seq 200); do [ -e seen ] && break; sleep 0.05; done; [ -e seen ] || exit 1; echo ' whole'", True)
        self.assertEqual((code, said, b"".join(shown)), (0, b"half whole\n", b"half whole\n"))

    def test_a_process_left_behind_that_keeps_the_output_open_holds_nothing(self):
        for left in ("sleep 60 & ", "while :; do echo more; done & "):  # silent, or talking without end
            t0 = time.time()
            code, said, _, _ = self.run_it(left + 'echo $! > left; head -c 300000 /dev/zero | tr "\\0" x; echo; echo last; exit 3')
            with contextlib.suppress(ProcessLookupError):  # one that still talks ends by itself, its output closed
                os.kill(int((self.dir / "left").read_text()), 9)
            self.assertLess(time.time() - t0, 30)
            self.assertEqual((code, said.count(b"x"), b"last\n" in said), (3, 300000, True))

    def test_one_that_closes_its_output_is_waited_for(self):
        self.assertEqual(self.run_it("echo said; exec >&- 2>&-; sleep 0.3; exit 4"), (4, b"said\n", "", False))


class Order(unittest.TestCase):
    def programs(self, targets, times):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        Path(folder.name, "plan.json").write_text(json.dumps({"fail_fast": False, "alone": False, "programs": [
            {"target": t, "header": t, "argv": [sys.executable, "-c", "import time; time.sleep(0.05)"], "cwd": folder.name, "env": {}, "kind": "program"}
            for t in targets]}))
        Path(folder.name, "times.json").write_text(json.dumps(times))
        return flaky.Programs(folder.name)

    def order(self, targets, times, lanes):
        """Runs them on `lanes` places: (as they started, those going on when each one started, the results)."""
        runs, started, going, beside = self.programs(targets, times), [], [], {}
        one = runs.one

        def noted(p, n):
            started.append(p["target"])
            going.append(p["target"])
            beside[p["target"]] = list(going)
            one(p, n)
            going.remove(p["target"])

        runs.one = noted
        with mock.patch.object(flaky, "ALONE", {"d": "a port"}), mock.patch.object(flaky, "at_once", lambda *a: lanes), \
                mock.patch.object(flaky, "runs_here", lambda: 1), mock.patch.object(flaky, "say_out", lambda *a: None), \
                mock.patch.object(flaky, "note", lambda text: None):
            runs.run()
        return started, beside, json.loads(Path(runs.folder, "done.json").read_text())

    TIMES = {"a": 1, "b": 5, "c": 3, "d": 9}

    def test_the_longest_first(self):
        # One place: with two, which of the two first threads is seen first is chance.
        started, _, results = self.order("abcde", self.TIMES, 1)
        self.assertEqual(started, ["e", "b", "c", "a", "d"], "one never timed comes first")
        self.assertEqual([r["target"] for r in results], list("abcde"))

    def test_those_to_run_by_themselves_come_after_all_the_others(self):
        started, beside, results = self.order("abcde", self.TIMES, 3)
        self.assertEqual((started[-1], beside["d"], len(started)), ("d", ["d"], 5))
        self.assertEqual([r["target"] for r in results], list("abcde"))

    def test_a_times_file_of_another_kind_is_no_time_at_all(self):
        with tempfile.TemporaryDirectory() as folder:
            for text, times in (("[1]", {}), ('{"a": "x", "b": 2}', {"b": 2}), ("{", {})):
                Path(folder, "times").write_text(text)
                self.assertEqual(flaky.read_times(folder + "/times"), times)

    def test_the_machines_times_are_used_only_when_they_are_given(self):
        with tempfile.TemporaryDirectory() as folder:
            theirs = Path(folder, "times")
            theirs.write_text('{"a": 7}')
            with mock.patch.dict(os.environ, {"HANGAR_TEST_TIMES": str(theirs)}):
                self.assertEqual(self.programs("a", self.TIMES).times, {"a": 7})
            self.assertEqual(self.programs("a", self.TIMES).times, self.TIMES)

    def test_how_many_at_once_follows_the_machine(self):
        def at(cpus, gigabytes):
            with mock.patch.object(flaky, "processors", lambda: cpus), mock.patch.object(flaky, "memory_left", lambda: gigabytes << 30), \
                    mock.patch.dict(os.environ, {"HANGAR_TESTS_AT_ONCE": ""}):
                return flaky.at_once()
        self.assertEqual(at(2, 1), 1)
        self.assertGreater(at(64, 200), at(32, 200))
        self.assertGreater(at(64, 200), at(64, 8))

    def test_a_folder_that_a_process_left_behind_still_fills_is_left_to_it(self):
        with tempfile.TemporaryDirectory() as base:
            os.makedirs(base + "/h0/busy")
            with mock.patch.object(flaky.shutil, "rmtree", lambda path, ignore_errors: None):
                env, own = flaky.own_folders({"XDG_RUNTIME_DIR": base}, base, 0)
            self.assertEqual((own, os.listdir(own[0])), ((base + "/h0_", base + "/p0"), []))

    def test_other_features_make_another_program(self):
        for options, expected in ((["--workspace", "--locked"], []), (["-p", "a", "--features", "x y", "--locked"], ["--features", "x y"]),
                                  (["--no-default-features", "--features=x", "--release"], ["--no-default-features", "--features=x", "--release"])):
            self.assertEqual(flaky.built_with(options), expected)

    def test_the_runs_of_a_machine_share_it(self):
        with tempfile.TemporaryDirectory() as folder:
            (Path(folder) / "plan.json").write_text(json.dumps({"programs": [], "fail_fast": False, "alone": False}))
            with mock.patch.dict(os.environ):
                os.environ.pop("HANGAR_TESTS_AT_ONCE", None)
                programs = flaky.Programs(folder)
                programs.lanes = 8
                for runs, places in ((1, 8), (2, 4), (3, 3), (20, 1)):
                    with mock.patch.object(flaky, "runs_here", return_value=runs):
                        self.assertEqual(programs.share(), places)
                os.environ["HANGAR_TESTS_AT_ONCE"] = "8"
                with mock.patch.object(flaky, "runs_here", return_value=3):
                    self.assertEqual(programs.share(), 8)

    def test_the_runs_of_a_machine_are_counted_once_each(self):
        with tempfile.TemporaryDirectory() as proc:
            for pid, line in ((10, "python3 -B /l/0/flaky.py programs /l/0"), (11, "python3 -B /l/0/flaky.py programs /l/0"),  # a fork of 10
                              (12, "python3 -B /l/1/flaky.py programs /l/1"), (13, "python3 -B /l/2/remote.py serve /l/2"), (14, "")):
                os.mkdir(f"{proc}/{pid}")
                Path(proc, str(pid), "cmdline").write_text(line.replace(" ", "\0") + "\0")
            os.mkdir(f"{proc}/15")  # gone meanwhile
            self.assertEqual(flaky.runs_here(proc), 2)

    def test_a_run_uses_fewer_places_beside_another_one_and_all_of_them_once_it_is_alone(self):
        for others, expected in ((lambda done: 2, 1), (lambda done: 1, 2), (lambda done: 1 if done else 2, 2)):
            runs, going, done, most = self.programs("abcdef", {}), [], [], []

            def one(p, n):
                going.append(n)
                most.append(len(going))
                time.sleep(0.1)
                going.remove(n)
                done.append(n)

            runs.one, runs.close = one, lambda *a: None
            runs.results = dict.fromkeys(range(6))
            with mock.patch.object(flaky, "at_once", lambda *a: 2), mock.patch.object(flaky, "SHARE_S", 0.01), \
                    mock.patch.object(flaky, "note", lambda text: None), mock.patch.object(flaky, "runs_here", lambda: others(done)), \
                    mock.patch.dict(os.environ, {"HANGAR_TESTS_AT_ONCE": ""}):
                runs.run()
            self.assertEqual((len(done), max(most)), (6, expected))

    def test_the_machine_is_read(self):
        self.assertGreaterEqual(flaky.processors(), 1)
        self.assertGreater(flaky.memory_left(), 0)


if __name__ == "__main__":
    unittest.main()
