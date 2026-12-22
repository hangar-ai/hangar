"""A check in two parts on two machines: what each runs, what is said, and what one part's failure does to the other."""

import contextlib
import importlib.util
import io
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

HERE = Path(__file__).resolve().parents[1]


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


rbuild = load("hangar_rbuild_under_test", HERE / "hangar_rbuild.py")
STOPPED = "import time; print('started', flush=True); time.sleep(30)"


def machine(label, state, status="running"):
    return {"label": f"{label} 1797900000 {state}", "actual_status": status}


class Parts(unittest.TestCase):
    def check(self, parts, keep_going=False, second=2):
        """Runs check_in_parts with each part played by a Python program -> (exit code, output, [(part, machine)], recorded)."""
        started, recorded = [], []

        def start(name, k, _plan, _keep_going, output):
            started.append((name, k))
            program = parts[name]
            if isinstance(program, list):
                program = program[sum(1 for n, _ in started if n == name) - 1]
            return subprocess.Popen([sys.executable, "-c", program], stdout=output or subprocess.DEVNULL, stderr=subprocess.STDOUT)

        with tempfile.TemporaryFile("w+b") as raw:
            out = io.TextIOWrapper(raw, encoding="utf-8", write_through=True)
            with mock.patch.multiple(rbuild, start_part=start, POOL=6, POOL_INDEX=1, toplevel=lambda: "/w", clean_head=lambda top: "abc",
                                     passed_record=lambda top, sha: recorded.append(sha)), \
                    contextlib.redirect_stdout(out), contextlib.redirect_stderr(io.StringIO()):
                code = rbuild.check_in_parts(second, keep_going, None)
            raw.seek(0)
            text = raw.read().decode()
            out.detach()
        return code, text, started, recorded

    def test_the_two_parts_are_the_whole_check(self):
        both = [s for part in rbuild.CHECK_PARTS.values() for s in part]
        self.assertCountEqual([s["name"] for s in both], [s["name"] for s in rbuild.CHECK_STEPS])

    def test_both_passed_vouches_for_the_commit(self):
        code, text, started, recorded = self.check({"lints and core": "", "tests": "print('test result: ok')"})
        self.assertEqual((code, recorded), (0, ["abc"]))
        self.assertEqual(started, [("lints and core", 1), ("tests", 2)])
        self.assertIn("test result: ok", text)

    def test_failed_tests_stop_the_lints_and_are_read_last(self):
        t0 = time.time()
        code, text, _, recorded = self.check({"lints and core": STOPPED, "tests": "import sys; print('one failed'); sys.exit(101)"})
        self.assertEqual((code, recorded), (101, []))
        self.assertTrue(text.rstrip().endswith("one failed"), text)
        self.assertLess(time.time() - t0, 20)

    def test_a_failed_lint_stops_the_tests_and_their_unfinished_output_is_not_shown(self):
        code, text, _, recorded = self.check({"lints and core": "import sys, time; time.sleep(1); sys.exit(3)", "tests": STOPPED})
        self.assertEqual((code, recorded, text), (3, [], ""))

    def test_keep_going_lets_both_finish(self):
        slow = "import time; time.sleep(1); print('tests done')"
        code, text, _, recorded = self.check({"lints and core": "import sys; sys.exit(3)", "tests": slow}, keep_going=True)
        self.assertEqual((code, recorded), (3, []))
        self.assertIn("tests done", text)

    def test_a_machine_that_cannot_be_had_gives_the_tests_back(self):
        gone = "import sys; print('no build machine: gone'); sys.exit(75)"
        code, text, started, recorded = self.check({"lints and core": "", "tests": [gone, "print('ran here')"]})
        self.assertEqual((code, recorded), (0, ["abc"]))
        self.assertEqual(started[1:], [("tests", 2), ("tests", 1)])
        self.assertEqual(text.strip(), "ran here")

    def test_no_machine_at_all_is_75_once(self):
        gone = "import sys; sys.exit(75)"
        code, _, started, _ = self.check({"lints and core": STOPPED, "tests": gone})
        self.assertEqual((code, len(started)), (75, 3))


class OtherMachine(unittest.TestCase):
    def pick(self, live):
        with mock.patch.multiple(rbuild, POOL=6, POOL_INDEX=1):
            return rbuild.other_machine(live)

    def test_an_idle_one_first_never_its_own(self):
        live = [machine("hangar-rbuild-1", "idle"), machine("hangar-rbuild-2", "busy"), machine("hangar-rbuild", "idle")]
        self.assertEqual(self.pick(live), 0)

    def test_a_busy_one_rather_than_none(self):
        self.assertEqual(self.pick([machine("hangar-rbuild-1", "busy"), machine("hangar-rbuild-4", "busy")]), 4)

    def test_none_is_rented_for_it(self):
        starting = [machine("hangar-rbuild-3", "boot"), machine("hangar-rbuild-2", "idle", "loading"), machine("hangar-rbuild-trial", "idle")]
        self.assertIsNone(self.pick([machine("hangar-rbuild-1", "busy"), *starting]))


if __name__ == "__main__":
    unittest.main()
