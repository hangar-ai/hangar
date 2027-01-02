"""Steps beside each other (vm/together.py): what runs with what, what is said, and what a red one stops. The steps are small shell
scripts, the test ones a fake cargo's (test_programs.py): no machine and no cargo needed."""
import json
import os
import re
import signal
import subprocess
import sys
import time
import unittest

import test_programs
import test_stop
from test_programs import OK, RED, VM

RUN = '''
import json, os, signal, subprocess, sys
sys.dont_write_bytecode = True
sys.path.insert(0, sys.argv[1])
import flaky, together
flaky.ALONE, flaky.SHARE_S, together.REST_ENDS_S = {}, 0.05, 0.3
def say(text):
    print("[rbuild-box] " + text, file=sys.stderr, flush=True)
def spawn(step):
    return {"env": dict(os.environ), "stdin": subprocess.DEVNULL, "start_new_session": True}
all_of_it = together.Together(json.loads(sys.argv[2]), spawn, say, sys.argv[3] == "keep")
def stop(*_):
    all_of_it.stop()
    os._exit(143)
signal.signal(signal.SIGTERM, stop)
result = all_of_it.run()
with open("result", "w") as f:
    json.dump(result, f)
'''


def sh(name, script, **more):
    return {"name": name, "argv": ["sh", "-c", script], **more}


def noted(name, seconds, end=""):
    """A script that notes when it begins and ends."""
    return f'echo "{name} begins" >> notes; sleep {seconds}; echo "{name} ends" >> notes; echo "{name} says"; {end}'


TEST = {"name": "test", "argv": ["cargo", "test", "--workspace", "--no-fail-fast"], "beside": True}


@unittest.skipUnless(sys.platform == "linux", "the box is a Linux machine")
class Together(test_programs.Step):
    # The programs' own tests are test_programs.py's.
    locals().update({name: None for name in dir(test_programs.Step) if name.startswith("test_")})

    def start(self, *steps, keep=False):
        (self.dir / "programs.json").write_text(json.dumps(self.programs))
        env = {**{k: v for k, v in os.environ.items() if k != "RUSTDOC"}, "PATH": f"{self.dir}/bin:{os.environ['PATH']}",
               "XDG_RUNTIME_DIR": str(self.dir / "run"), "HOME": str(self.dir / "home"), "CARGO_TARGET_DIR": str(self.dir / "target"),
               "HANGAR_TESTS_AT_ONCE": "4"}
        return subprocess.Popen([sys.executable, "-c", RUN, str(VM), json.dumps(steps), "keep" if keep else ""], cwd=self.dir, env=env,
                                text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)

    def go(self, *steps, keep=False):
        """-> ({step: code} in the order given, the run's code)"""
        proc, began = self.start(*steps, keep=keep), time.time()
        self.said = proc.communicate(timeout=60)[0]
        self.took = time.time() - began
        done, code = json.loads((self.dir / "result").read_text())
        self.done = done
        return {s["name"]: s["code"] for s in done}, code

    def noted(self):
        return (self.dir / "notes").read_text().splitlines()

    def note_program(self, name, seconds, end=OK.format("m::only")):
        return f'echo "{name} begins" >> {self.dir}/notes; sleep {seconds}; echo "{name} ends" >> {self.dir}/notes; {end}'

    def before(self, *words):
        """These come one after the other in what was said."""
        at = 0
        for word in words:
            found = self.said.find(word, at)
            self.assertNotEqual(found, -1, f"{word!r} does not come after the ones before it in:\n{self.said}")
            at = found + len(word)

    def test_one_goes_on_beside_the_others_which_follow_each_other_and_its_words_stay_together(self):
        codes, code = self.go(sh("a", "echo a1; sleep 0.5; echo a2; echo a3 >&2", beside=True), sh("b", noted("b", 0.2)), sh("c", noted("c", 0.6)),
                              sh("d", noted("d", 0)))
        self.assertEqual((list(codes), code), (["a", "b", "c", "d"], 0))
        self.assertEqual(self.noted(), ["b begins", "b ends", "c begins", "c ends", "d begins", "d ends"])
        self.before("] b: sh", "b says", "] c: sh", "c says", "] a: sh", "a1", "a2", "] d: sh")
        self.assertRegex(self.said, r"beside the steps after it\)\n(a1\na2\na3|a3\na1\na2|a1\na3\na2)\n\[rbuild-box\] d:")

    def test_the_last_one_is_waited_for_and_read_as_it_comes(self):
        codes, code = self.go(sh("a", "sleep 0.4; echo late", beside=True), sh("b", "echo b says"))
        self.assertEqual((codes, code), ({"a": 0, "b": 0}, 0))
        self.before("b says", "] a: sh", "late")

    def test_a_red_one_beside_stops_the_one_in_front_at_once_and_is_read_last(self):
        codes, code = self.go(sh("a", "sleep 0.3; echo boom; exit 3", beside=True), sh("b", noted("b", 30)), sh("c", noted("c", 0)))
        self.assertEqual((codes, code), ({"a": 3}, 3))
        self.assertLess(self.took, 10)
        self.assertEqual(self.noted(), ["b begins"])
        self.before("] b: sh", "] a: sh", "boom", "b stopped before its end: a is red")

    def test_a_red_one_in_front_stops_the_one_beside(self):
        codes, code = self.go(sh("a", "echo a1; sleep 30", beside=True), sh("b", "sleep 0.2; echo boom; exit 4"), sh("c", noted("c", 0)))
        self.assertEqual((codes, code), ({"b": 4}, 4))
        self.assertLess(self.took, 10)
        self.assertNotIn("\na1\n", self.said)
        self.before("boom", "a stopped before its end: b is red")

    def test_keep_going_lets_every_one_finish(self):
        codes, code = self.go(sh("a", "sleep 0.3; exit 3", beside=True), sh("b", "exit 4"), sh("c", "true"), keep=True)
        self.assertEqual((codes, code), ({"a": 3, "b": 4, "c": 0}, 4))

    def test_the_programs_of_a_test_step_run_while_the_next_one_goes_on(self):
        self.program("a", "lib", "a", self.note_program("a", 0.6))
        codes, code = self.go(TEST, sh("b", noted("b", 0.8)))
        self.assertEqual((codes, code), ({"test": 0, "b": 0}, 0))
        self.assertEqual(self.noted()[-1], "b ends")
        self.assertEqual(sorted(self.noted()[:2]), ["a begins", "b begins"])
        self.before("Compiling a", "] b: sh", "b says", "] test: cargo", "test m::only ... ok")

    def test_the_programs_of_what_is_compiled_wait_for_it_and_the_others_do_not(self):
        self.program("a", "lib", "a", self.note_program("a", 0.1))
        self.program("b", "lib", "b", self.note_program("b", 0.1))
        codes, code = self.go(TEST, sh("others", noted("others", 1.5), compiles=["a"]))
        self.assertEqual((codes, code), ({"test": 0, "others": 0}, 0))
        self.assertEqual([x for x in self.noted() if x[0] in "ao" and x != "others begins"], ["others ends", "a begins", "a ends"])
        self.assertLess(self.noted().index("b ends"), self.noted().index("others ends"))

    def test_what_compiles_the_crate_of_all_the_programs_waits_for_them(self):
        self.program("a", "lib", "a", self.note_program("a", 0.4))
        codes, code = self.go(TEST, sh("light", noted("light", 0)), sh("heavy", noted("heavy", 0), compiles=["a"]))
        self.assertEqual((codes, code), ({"test": 0, "light": 0, "heavy": 0}, 0))
        self.assertEqual(self.noted()[-3:], ["a ends", "heavy begins", "heavy ends"])

    def test_a_test_step_after_one_whose_programs_were_kept_back_ends(self):
        self.program("a", "lib", "a", self.note_program("a", 0.1))
        self.program("b", "lib", "b", self.note_program("b", 0.1))
        codes, code = self.go(TEST, sh("others", noted("others", 0.3), compiles=["a"]), {**TEST, "name": "rule", "beside": False})
        self.assertEqual((codes, code), ({"test": 0, "others": 0, "rule": 0}, 0))
        self.assertEqual((self.times("a", "lib", "a"), self.times("b", "lib", "b")), (2, 2))

    def test_a_program_that_failed_runs_again_alone_with_the_one_in_front_held_still(self):
        again = f'if [ -e {self.dir}/again ]; then echo "alone begins" >> {self.dir}/notes; sleep 0.6; echo "alone ends" >> {self.dir}/notes; ' \
                f'{OK.format("m::only")} exit 0; fi; touch {self.dir}/again; {RED.format("m::only")}'
        self.program("a", "lib", "a", again)
        codes, code = self.go(TEST, sh("b", "for i in $(seq 15); do echo tick >> notes; sleep 0.1; done"))
        self.assertEqual((codes, code), ({"test": 0, "b": 0}, 0))
        self.assertEqual(self.done[0]["flaky"], [{"target": "-p a --lib", "tests": ["m::only"]}])
        at = self.noted().index("alone begins")
        self.assertLessEqual(self.noted().index("alone ends") - at, 2, self.noted())  # one tick at most was on its way
        self.assertEqual(self.noted().count("tick"), 15)
        self.before("] b: sh", "] test: cargo", "running it once more, alone", "flaky under load: -p a --lib — m::only", "(goes on)")

    def test_a_program_red_twice_stops_the_one_in_front_and_is_named_in_its_step(self):
        self.program("a", "lib", "a", RED.format("m::only"))
        codes, code = self.go(TEST, sh("b", noted("b", 30)))
        self.assertEqual((codes, code), ({"test": 101}, 101))
        self.assertLess(self.took, 15)
        steps = re.findall(r"\[rbuild-box\] (test: cargo |b: sh |failed twice, alone too: -p a --lib)", self.said)
        self.assertEqual(steps[-1], "failed twice, alone too: -p a --lib")
        self.assertIn("test: cargo ", steps[-3:-1], "the PC reads which step it is of in the line of a step before it")
        self.assertNotIn("b: sh ", steps[steps.index("b: sh ") + 1:])

    def test_a_build_that_fails_stops_the_ones_beside(self):
        (self.dir / "broken").touch()
        codes, code = self.go(sh("a", "sleep 30", beside=True), TEST, sh("b", noted("b", 0)))
        self.assertEqual((codes, code), ({"test": 1}, 1))
        self.assertLess(self.took, 10)

    def test_a_stopped_run_leaves_nothing_of_either_even_one_held_still(self):
        stubborn = "echo $$ >> pids; (trap '' TERM; exec sleep 60) & echo $! >> pids; wait"
        self.program("a", "lib", "a", f'echo $$ >> {self.dir}/pids; [ -e {self.dir}/again ] && {{ touch {self.dir}/alone; sleep 60; }}; touch {self.dir}/again; exit 101')
        proc = self.start(sh("c", stubborn, beside=True), TEST, sh("b", stubborn))
        self.assertTrue(test_stop.soon((self.dir / "alone").exists))
        began = time.time()
        proc.send_signal(signal.SIGTERM)
        self.assertEqual(proc.wait(20), 143)
        self.assertLess(time.time() - began, 5, "what is over is not waited for")
        proc.stdout.close()
        pids = [int(p) for p in (self.dir / "pids").read_text().split()]
        self.assertEqual(len(pids), 6)
        self.assertTrue(test_stop.soon(lambda: not any(test_stop.alive(p) for p in pids), 3))


if __name__ == "__main__":
    unittest.main()
