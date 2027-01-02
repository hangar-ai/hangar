"""The programs of a test step that start while cargo still builds the others (vm/flaky.py, AsBuilt and Early): a fake cargo that
takes its time, and programs that are small scripts. No machine and no cargo needed."""
import json
import os
import re
import signal
import subprocess
import sys
import time
import unittest
from pathlib import Path
from unittest import mock

import test_programs
import test_stop
import test_together
from test_programs import OK, RED, VM, flaky
from test_together import sh

# As cargo: each program is told of once it is there, then the others are built (`slow`, in seconds), then all are started.
SLOW = test_programs.CARGO.replace('for package, kind, name, script, target in programs:', r'''
import time
if runner and os.path.exists("slow"):
    time.sleep(float(open("slow").read()))
    open("notes", "a").write("all built\n")
if os.path.exists("broken-late"):
    sys.exit("error: could not compile `z` (lib test) due to 1 previous error")
for package, kind, name, script, target in programs:''').replace('lines = here")', 'lines = here", **json.load(open("more.json")))')


class Slow(test_programs.Step):
    locals().update({name: None for name in dir(test_programs.Step) if name.startswith("test_")})

    def setUp(self):
        super().setUp()
        self.assertIn("all built", SLOW)
        self.script("bin/cargo", SLOW)
        self.late(1.2)
        self.more()
        flags = mock.patch.dict(os.environ, {"HANGAR_TESTS_AS_BUILT": "1"})
        flags.start()
        self.addCleanup(flags.stop)

    def at_the_end(self, tests):
        """Another list than the workspace's, in a copy of the scripts: the programs are run by a process of their own."""
        for name in ("flaky.py", "together.py"):
            (self.dir / name).write_text((VM / name).read_text())
        text = (self.dir / "flaky.py").read_text()
        self.assertEqual(text.count("\n# A program that still runs after"), 1)
        (self.dir / "flaky.py").write_text(text.replace("\n# A program that still runs after", f"\nAT_THE_END = {tests!r}\n# A program that still runs after"))
        for module in (test_programs, test_together):
            there = mock.patch.object(module, "VM", self.dir)
            there.start()
            self.addCleanup(there.stop)

    def late(self, seconds):
        (self.dir / "slow").write_text(str(seconds))

    def more(self, **env):
        """What cargo gives the programs besides."""
        (self.dir / "more.json").write_text(json.dumps(env))

    def noting(self, name, end=OK.format("m::only"), seconds=0.1):
        return f'echo "{name} begins" >> {self.dir}/notes; sleep {seconds}; echo "{name} ends" >> {self.dir}/notes; {end}'

    def noted(self):
        return (self.dir / "notes").read_text().splitlines()

    def known(self):
        """A first run, that learns what cargo gives each program."""
        self.late(0)
        result = self.step()
        self.late(1.2)
        (self.dir / "notes").unlink()
        for ran in (self.dir / "ran").iterdir():
            ran.unlink()
        return result

    def before_the_end(self, name):
        noted = self.noted()
        return noted.index(f"{name} begins") < noted.index("all built")


@unittest.skipUnless(sys.platform == "linux", "the box is a Linux machine")
class Step(Slow):
    def test_once_known_a_program_runs_while_the_others_are_built_with_the_same_words_and_verdict(self):
        self.program("a", "lib", "a", self.noting("a"))
        self.program("b", "doc", "b", self.noting("doc"))
        self.assertEqual(self.step(), (0, [], [], []))
        self.assertFalse(self.before_the_end("a"), "nothing says yet how cargo starts it")
        first = (self.dir / "ran/a-lib-a").read_text()
        self.known()
        self.assertEqual(self.step(), (0, [], [], []))
        self.assertTrue(self.before_the_end("a"))
        self.assertFalse(self.before_the_end("doc"), "a doc test needs all that is built")
        self.assertEqual((self.times("a", "lib", "a"), self.times("b", "doc", "b")), (1, 1))
        place = re.compile(r"/run/([hp])\d+")  # any of them
        self.assertEqual(place.sub(r"\1", (self.dir / "ran/a-lib-a").read_text()), place.sub(r"\1", first))
        self.assertEqual(self.shown.count("test result: ok."), 2)
        self.assertIn("2 test programs, ", self.shown)
        self.assertIn("1 of them ran while the others were built", self.shown)
        self.assertLess(self.shown.index("Compiling a"), self.shown.index("Running unittests a"))

    def test_without_the_variable_all_is_built_first(self):
        self.program("a", "lib", "a", self.noting("a"))
        self.known()
        self.assertEqual(self.step(HANGAR_TESTS_AS_BUILT="")[0], 0)
        self.assertFalse(self.before_the_end("a"))
        self.assertNotIn("while the others were built", self.shown)

    def test_a_step_that_stops_at_its_first_red_or_that_filters_builds_all_first(self):
        self.program("a", "lib", "a", self.noting("a"))
        self.known()
        for args in (("--workspace",), ("--workspace", "--no-fail-fast", "--", "one")):
            self.assertEqual(self.step(*args)[0], 0)
            self.assertFalse(self.before_the_end("a"))
            (self.dir / "notes").unlink()

    def test_a_program_cargo_starts_otherwise_than_the_last_time_runs_again_and_that_run_counts(self):
        self.program("a", "lib", "a", self.noting("a", 'if [ "$NEW" = yes ]; then ' + RED.format("m::only") + "; fi; " + OK.format("m::only")))
        self.known()
        self.more(NEW="yes")
        code, _, again, _ = self.step()
        self.assertEqual((code, again), (101, ["-p a --lib"]))
        self.assertTrue(self.before_the_end("a"))
        self.assertIn("again, as cargo starts them otherwise than the last time: -p a --lib", self.shown)
        self.assertNotIn("test result: ok", self.shown)
        (self.dir / "notes").unlink()
        self.more()
        self.assertEqual(self.step()[0], 0)
        self.assertEqual(self.shown.count("FAILED"), 0, "the first one's red is not cargo's")

    def test_a_red_one_runs_again_alone_once_all_is_built(self):
        self.program("a", "lib", "a", self.noting("a", f'[ -e {self.dir}/passes ] || {{ touch {self.dir}/passes; {RED.format("m::only")}; }}; {OK.format("m::only")}'))
        self.program("b", "lib", "b", self.noting("b", RED.format("m::only")))
        (self.dir / "passes").touch()
        self.known()
        (self.dir / "passes").unlink()
        code, found, again, _ = self.step()
        self.assertEqual((code, found, again), (101, [{"target": "-p a --lib", "tests": ["m::only"]}], ["-p b --lib"]))
        noted = self.noted()
        self.assertEqual([noted[:noted.index("all built")].count(f"{x} begins") for x in "ab"], [1, 1])
        self.assertEqual([noted.count(f"{x} begins") for x in "ab"], [2, 2])

    def test_a_build_that_fails_is_red_and_leaves_nothing_running(self):
        self.program("a", "lib", "a", f'if [ -e {self.dir}/slow ]; then echo $$ >> {self.dir}/pids; sleep 30; fi; {OK.format("m::only")}')
        (self.dir / "slow").unlink()
        self.assertEqual(self.step()[0], 0)
        self.late(0.8)
        (self.dir / "broken-late").touch()
        began = time.time()
        self.assertEqual(self.step()[:3], (1, [], []))
        self.assertLess(time.time() - began, 10)
        self.assertIn("could not compile `z`", self.shown)
        self.assertNotIn("test result", self.shown)
        self.assertTrue(test_stop.soon(lambda: not any(test_stop.alive(int(p)) for p in (self.dir / "pids").read_text().split()), 3))

    def test_the_tests_that_watch_a_clock_and_the_crates_that_run_cargo_wait_for_the_end(self):
        self.at_the_end({"-p b --lib": (), "-p a --lib": ("m::clock",)})
        both = ("m::clock::x", "m::quick::y", "m::quick::z")
        said = 'n=0; for t in "$@"; do case $t in --*) ;; *) n=$((n+1));; esac; done; echo "running $n tests"; echo "test result: ok. $n passed; 0 failed; 0 ignored; 0 measured; 0 filtered out"'
        self.program("a", "lib", "a", f'echo "a $* begins" >> {self.dir}/notes; {said}', both)
        self.program("b", "lib", "b", self.noting("b"))
        self.program("b", "test", "it", self.noting("it"))
        self.program("c", "lib", "c", self.noting("c"))
        (self.dir / "c").mkdir()
        (self.dir / "c/lib.rs").write_text('std::env::var("CARGO")')
        self.known()
        (self.dir / "target/test-programs/times.json").write_text(json.dumps({"-p a --lib": 60}))
        self.assertEqual(self.step()[0], 0)
        noted, end = self.noted(), self.noted().index("all built")
        self.assertIn("it begins", noted[:end])
        self.assertEqual([x for x in noted[:end] if x.startswith("a ")], ["a --exact m::quick::y m::quick::z begins"])
        self.assertEqual([x for x in noted[end:] if x.startswith("a ")], ["a --exact m::clock::x begins"])
        for name in ("b begins", "c begins"):
            self.assertIn(name, noted[end:])

    def test_what_runs_them_killed_during_the_build_is_never_green_by_itself(self):
        self.program("a", "lib", "a", self.noting("a", f'[ -e {self.dir}/kill ] && {{ rm {self.dir}/kill; kill -9 $PPID; }}; ' + OK.format("m::only")))
        self.known()
        (self.dir / "kill").touch()
        self.assertEqual(self.step()[0], 0)
        noted = self.noted()
        self.assertEqual(noted.count("a begins"), 2, "it ran again, whole")
        self.assertIn("start again, all of them", self.shown)

    def test_nothing_goes_on_once_the_step_itself_is_killed(self):
        self.program("a", "lib", "a", f'echo $$ >> {self.dir}/pids; [ -e {self.dir}/stay ] && sleep 60; {OK.format("m::only")}')
        self.program("b", "lib", "b", self.noting("b"))
        self.known()
        (self.dir / "stay").touch()
        (self.dir / "pids").unlink()
        self.late(8)
        (self.dir / "programs.json").write_text(json.dumps(self.programs))
        env = {**os.environ, "PATH": f"{self.dir}/bin:{os.environ['PATH']}", "XDG_RUNTIME_DIR": str(self.dir / "run"),
               "HOME": str(self.dir / "home"), "CARGO_TARGET_DIR": str(self.dir / "target"), "HANGAR_TESTS_AT_ONCE": "4"}
        proc = subprocess.Popen([sys.executable, "-c", test_programs.STEP, str(VM), json.dumps(["cargo", "test", "--workspace", "--no-fail-fast"])],
                                cwd=self.dir, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
        self.addCleanup(lambda: test_stop.alive(proc.pid) and os.killpg(proc.pid, signal.SIGKILL))
        self.assertTrue(test_stop.soon(lambda: (self.dir / "pids").exists() and (self.dir / "pids").read_text().strip()))
        proc.kill()
        proc.wait()
        self.assertTrue(test_stop.soon(lambda: not test_stop.alive(int((self.dir / "pids").read_text().split()[0])), 3))


@unittest.skipUnless(sys.platform == "linux", "the box is a Linux machine")
class Beside(Slow):
    """The same, with the steps after it (vm/together.py)."""
    start, go, before = (getattr(test_together.Together, name) for name in ("start", "go", "before"))
    TEST = test_together.TEST

    def test_the_words_come_under_the_step_and_what_watches_a_clock_waits_for_the_step_that_compiles(self):
        self.at_the_end({"-p b --lib": ()})
        self.program("a", "lib", "a", self.noting("a"))
        self.program("b", "lib", "b", self.noting("b"))
        self.known()
        codes, code = self.go(self.TEST, sh("others", f'echo "others begins" >> {self.dir}/notes; sleep 0.8; echo "others ends" >> {self.dir}/notes', compiles=["z"]))
        self.assertEqual((codes, code), ({"test": 0, "others": 0}, 0))
        self.assertEqual(self.noted(), ["a begins", "a ends", "all built", "others begins", "others ends", "b begins", "b ends"])
        # Notes and programs' output are two streams: each is in order.
        self.before("Compiling a", "] others: sh", "] test: cargo", "2 test programs", "1 of them ran while")
        self.before("] test: cargo", "Running unittests a", "Running unittests b")

    def test_a_stopped_run_leaves_nothing_of_a_build_and_its_programs(self):
        self.program("a", "lib", "a", f'echo $$ >> {self.dir}/pids; [ -e {self.dir}/stay ] && {{ (trap "" TERM; exec sleep 60) & echo $! >> {self.dir}/pids; wait; }}; {OK.format("m::only")}')
        self.late(0)
        self.step()
        (self.dir / "stay").touch()
        (self.dir / "pids").unlink()
        self.late(30)
        proc = self.start(self.TEST, sh("b", "true"))
        self.addCleanup(proc.stdout.close)
        self.assertTrue(test_stop.soon(lambda: (self.dir / "pids").exists() and len((self.dir / "pids").read_text().split()) == 2))
        proc.send_signal(signal.SIGTERM)
        self.assertEqual(proc.wait(20), 143)
        self.assertTrue(test_stop.soon(lambda: not any(test_stop.alive(int(p)) for p in (self.dir / "pids").read_text().split()), 3))

    def test_a_red_one_beside_stops_the_build_and_its_programs(self):
        self.program("a", "lib", "a", f'echo $$ >> {self.dir}/pids; [ -e {self.dir}/stay ] && sleep 60; {OK.format("m::only")}')
        self.late(0)
        self.step()
        (self.dir / "stay").touch()
        (self.dir / "pids").unlink()
        self.late(30)
        codes, code = self.go(sh("red", "sleep 1; exit 3", beside=True), self.TEST, sh("b", "true"))
        self.assertEqual((codes, code), ({"red": 3}, 3))
        self.assertLess(self.took, 12)
        self.assertFalse(any(test_stop.alive(int(p)) for p in (self.dir / "pids").read_text().split()))


class Room(unittest.TestCase):
    def early(self, gigabytes, going=0, building=True):
        with mock.patch.object(flaky, "at_once", lambda *a: 4):
            runs = flaky.Early("/nowhere")
        runs.building, runs.going = building, going
        runs.todo = [{"target": "-p a --lib", "n": 0, "late": True}, {"target": "-p b --lib", "n": 1}]
        with mock.patch.object(flaky, "memory_left", lambda: int(gigabytes * (1 << 30))), mock.patch.object(flaky, "runs_here", lambda: 1), \
                mock.patch.dict(os.environ, {"HANGAR_TESTS_AT_ONCE": ""}):
            return runs.next(0)

    def test_while_cargo_builds_a_program_starts_only_beside_the_compilers_seven_gigabytes(self):
        self.assertIs(self.early(7.9), False)
        self.assertEqual(self.early(8)["target"], "-p b --lib")
        self.assertIs(self.early(9.9, going=2), False, "those that run may not have taken theirs yet")
        self.assertEqual(self.early(10, going=2)["target"], "-p b --lib")
        self.assertEqual(self.early(1, building=False)["target"], "-p a --lib")


class Switch(unittest.TestCase):
    def test_only_the_workspaces_tests_start_as_built_and_the_pc_can_say_no(self):
        sys.path.insert(0, str(VM.parent))
        self.addCleanup(sys.path.remove, str(VM.parent))
        import hangar_rbuild
        import remote
        steps = {s["name"]: s for s in hangar_rbuild.CHECK_STEPS}
        self.assertEqual([name for name, s in steps.items() if s.get("as_built")], ["test"])
        self.assertEqual(remote.tests_env({"as_built": ""}, steps["test"]).get("HANGAR_TESTS_AS_BUILT"), "1")
        for payload, name in (({"as_built": "0"}, "test"), ({}, "test core headless")):
            self.assertNotIn("HANGAR_TESTS_AS_BUILT", remote.tests_env(payload, steps[name]))

    def test_the_list_of_tests_that_watch_a_clock_names_tests_that_exist(self):
        crates = Path(__file__).resolve().parents[3] / "crates"
        for target, modules in flaky.AT_THE_END.items():
            folder = crates / target.split()[1]
            self.assertTrue(folder.is_dir(), target)
            files = {str(f.relative_to(folder / "src").with_suffix("")) for f in (folder / "src").rglob("*.rs")}
            for module in modules:
                parts = module.split("::")
                at = max((n for n in range(1, len(parts) + 1) if {"/".join(parts[:n]), "/".join(parts[:n]) + "/mod"} & files), default=0)
                self.assertGreater(at, 0, f"{target}: no file for {module}")


if __name__ == "__main__":
    unittest.main()
