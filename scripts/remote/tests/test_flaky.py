"""Tests of the second run of a failed test target (vm/flaky.py): a fake `cargo` that prints what cargo prints.

    python3 -B -m unittest discover -s scripts/remote/tests
"""
import contextlib
import io
import json
import os
import stat
import sys
import tempfile
import unittest

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "vm"))
import flaky  # noqa: E402

# The fake cargo: the first call (--workspace) fails the way a full run under load does; a call for one target
# answers FAKE_ALONE ("pass", "fail"); FAKE_FIRST "build" is a compile error instead. Every call is logged.
FAKE = r'''#!/usr/bin/env python3
import json, os, sys
with open(os.environ["FAKE_LOG"], "a") as f:
    f.write(json.dumps(sys.argv[1:]) + "\n")
args = sys.argv[1:]
if "--workspace" in args:
    if os.environ.get("FAKE_FIRST") == "build":
        print("error[E0425]: cannot find value `x` in this scope", file=sys.stderr)
        print("error: could not compile `hangar-app` (bin \"hangar-ai\") due to 1 previous error", file=sys.stderr)
        sys.exit(101)
    print("running 3 tests\ntest a::ok ... ok")
    print("test b::slow ... ok")
    print("\nfailures:\n\nfailures:\n    b::slow\n\ntest result: FAILED. 2 passed; 1 failed\n")
    print("error: test failed, to rerun pass `-p hangar-core --lib`", file=sys.stderr)
    print("running 2 tests\nfailures:\n\n---- app::timer stdout ----\nthread panicked\n\nfailures:\n    app::timer\n    app::delay\n")
    print("test result: FAILED. 0 passed; 2 failed\n")
    print("error: test failed, to rerun pass `-p hangar-app --bin hangar-ai`", file=sys.stderr)
    print("error: 2 targets failed:\n    `-p hangar-core --lib`\n    `-p hangar-app --bin hangar-ai`", file=sys.stderr)
    sys.exit(101)
target = " ".join(a for a in args if a not in ("test", "--locked", "--no-fail-fast"))
if os.environ.get("FAKE_ALONE") == "fail" or (os.environ.get("FAKE_ALONE") == "fail-app" and "hangar-ai" in target):
    print("running 1 test\nfailures:\n    again::boom\n\ntest result: FAILED. 0 passed; 1 failed")
    print("error: test failed, to rerun pass `%s`" % target, file=sys.stderr)
    print("error: 1 target failed:\n    `%s`" % target, file=sys.stderr)
    sys.exit(101)
print("test result: ok. 4088 passed; 0 failed")
'''


class Fake(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.cargo = os.path.join(self.tmp.name, "cargo")
        with open(self.cargo, "w") as f:
            f.write(FAKE)
        os.chmod(self.cargo, os.stat(self.cargo).st_mode | stat.S_IXUSR)
        self.log = os.path.join(self.tmp.name, "calls")
        # cargo's way, one program after the other: what a step falls back to (several at a time: test_programs.py)
        self.env = dict(os.environ, FAKE_LOG=self.log, HANGAR_TESTS_AT_ONCE="1")

    def step(self, env=None, argv=None):
        said = []
        argv = argv or [self.cargo, "test", "--workspace", "--locked", "--no-fail-fast"]
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            sys.stdout.buffer = io.BytesIO()
            sys.stderr.buffer = io.BytesIO()
            res = flaky.run_test_step(argv, said.append, env={**self.env, **(env or {})}, cwd=self.tmp.name)
        return res, said

    def calls(self):
        with open(self.log) as f:
            return [json.loads(line) for line in f]


class SecondRun(Fake):
    def test_targets_that_pass_alone_make_the_step_green_and_are_named_flaky(self):
        (code, found, again), said = self.step({"FAKE_ALONE": "pass"})
        self.assertEqual((code, again), (0, []))
        self.assertEqual(found, [{"target": "-p hangar-core --lib", "tests": ["b::slow"]},
                                 {"target": "-p hangar-app --bin hangar-ai", "tests": ["app::timer", "app::delay"]}])
        self.assertIn("flaky under load: -p hangar-core --lib — b::slow", said)
        self.assertIn("flaky under load: -p hangar-app --bin hangar-ai — app::timer, app::delay", said)
        self.assertEqual(said[-2:], [flaky.flaky_line(f["target"], f["tests"]) for f in found])

    def test_each_target_runs_once_more_alone_with_the_steps_own_flags(self):
        self.step({"FAKE_ALONE": "pass"})
        calls = self.calls()
        self.assertEqual(calls[1:], [["test", "-p", "hangar-core", "--lib", "--locked", "--no-fail-fast"],
                                     ["test", "-p", "hangar-app", "--bin", "hangar-ai", "--locked", "--no-fail-fast"]])

    def test_the_libtest_arguments_after_the_dashes_are_kept(self):
        self.step({"FAKE_ALONE": "pass"}, [self.cargo, "test", "--workspace", "--no-default-features", "--", "--test-threads=2"])
        self.assertEqual(self.calls()[1][-2:], ["--", "--test-threads=2"])
        self.assertIn("--no-default-features", self.calls()[1])
        self.assertNotIn("--workspace", self.calls()[1])

    def test_a_target_that_fails_twice_stays_red(self):
        (code, found, again), said = self.step({"FAKE_ALONE": "fail"})
        self.assertNotEqual(code, 0)
        self.assertEqual(again, ["-p hangar-core --lib", "-p hangar-app --bin hangar-ai"])
        self.assertEqual(found, [])
        self.assertEqual(len(self.calls()), 3)  # the check's run and one more per target, never a third

    def test_one_flaky_target_does_not_hide_the_one_that_failed_twice(self):
        (code, found, again), said = self.step({"FAKE_ALONE": "fail-app"})
        self.assertNotEqual(code, 0)
        self.assertEqual(again, ["-p hangar-app --bin hangar-ai"])
        self.assertEqual([f["target"] for f in found], ["-p hangar-core --lib"])
        self.assertEqual(len(self.calls()), 3)

    def test_a_compile_error_is_red_without_a_second_run(self):
        (code, found, again), said = self.step({"FAKE_FIRST": "build"})
        self.assertNotEqual(code, 0)
        self.assertEqual((found, again, said), ([], [], []))
        self.assertEqual(len(self.calls()), 1)

    def test_a_green_step_runs_once(self):
        argv = [self.cargo, "test", "-p", "hangar-core"]
        (code, found, again), said = self.step({"FAKE_ALONE": "pass"}, argv)
        self.assertEqual((code, found, again), (0, [], []))
        self.assertEqual(len(self.calls()), 1)


class Reading(unittest.TestCase):
    def test_only_cargo_test_steps_run_again(self):
        self.assertTrue(flaky.is_test_step(["cargo", "test", "--workspace"]))
        self.assertTrue(flaky.is_test_step(["cargo", "+nightly", "test"]))
        self.assertFalse(flaky.is_test_step(["cargo", "clippy", "--workspace"]))
        self.assertFalse(flaky.is_test_step(["cargo", "fmt", "--all", "--check"]))

    def test_the_target_list_is_cargos_last_lines(self):
        text = "error: 2 targets failed:\n    `-p a --lib`\n    `-p b --test t`\n"
        self.assertEqual(flaky.failed_targets(text), ["-p a --lib", "-p b --test t"])
        self.assertEqual(flaky.failed_targets("error: test failed, to rerun pass `-p a --lib`\n"), [])

    def test_a_doctest_target_and_colours(self):
        err = "\x1b[1m\x1b[31merror\x1b[0m: 1 target failed:\n    `-p a --doc`\n"
        self.assertEqual(flaky.failed_targets(err), ["-p a --doc"])
        self.assertEqual(flaky.rerun_argv(["cargo", "test", "--workspace", "--locked"], "-p a --doc"),
                         ["cargo", "test", "-p", "a", "--doc", "--locked"])

    def test_a_workspace_step_with_several_packages_is_narrowed_to_the_target(self):
        argv = ["cargo", "test", "-p", "a", "-p", "b", "--locked"]
        self.assertEqual(flaky.rerun_argv(argv, "-p b --bin x"), ["cargo", "test", "-p", "b", "--bin", "x", "--locked"])

    def test_library_retry_replaces_the_original_selector_once(self):
        argv = ["cargo", "test", "--locked", "-p", "a", "-p", "b", "--lib", "--", "--exact", "my_test"]
        self.assertEqual(flaky.rerun_argv(argv, "-p b --lib"),
                         ["cargo", "test", "-p", "b", "--lib", "--locked", "--", "--exact", "my_test"])

    def test_named_target_retry_drops_other_targets_and_keeps_build_flags(self):
        argv = ["cargo", "+stable", "test", "--package=a", "--test", "one", "--test=two", "--bins",
                "--target", "aarch64-apple-darwin", "--features", "ui", "--no-fail-fast"]
        self.assertEqual(flaky.rerun_argv(argv, "-p a --test two"),
                         ["cargo", "+stable", "test", "-p", "a", "--test", "two",
                          "--target", "aarch64-apple-darwin", "--features", "ui", "--no-fail-fast"])

    def test_qualified_retry_removes_workspace_exclusions(self):
        argv = ["cargo", "test", "--workspace", "--exclude", "a", "--exclude=b", "--all-targets"]
        self.assertEqual(flaky.rerun_argv(argv, "-p c --lib"), ["cargo", "test", "-p", "c", "--lib"])

    def test_unqualified_retry_keeps_the_package(self):
        argv = ["cargo", "test", "-p", "a", "--lib", "--locked"]
        self.assertEqual(flaky.rerun_argv(argv, "--lib"), ["cargo", "test", "--lib", "-p", "a", "--locked"])


class Log(unittest.TestCase):
    def test_the_flaky_names_are_appended_with_time_worktree_and_target(self):
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, "state", "flaky.jsonl")
            steps = [{"name": "fmt", "code": 0},
                     {"name": "test", "code": 0, "flaky": [{"target": "-p a --lib", "tests": ["t::x", "t::y"]}]}]
            first = flaky.log_flaky(path, "/w/one", steps)
            flaky.log_flaky(path, "/w/two", [{"name": "test", "flaky": [{"target": "-p b --bin b", "tests": []}]}])
            flaky.log_flaky(path, "/w/three", [{"name": "test", "code": 0}])  # nothing flaky: nothing written
            with open(path) as f:
                rows = [json.loads(line) for line in f]
        self.assertEqual(len(rows), 2)
        self.assertEqual(rows[0], first[0])
        self.assertEqual((rows[0]["worktree"], rows[0]["target"], rows[0]["tests"]), ("/w/one", "-p a --lib", ["t::x", "t::y"]))
        self.assertTrue(rows[0]["time"])
        self.assertEqual(rows[1]["worktree"], "/w/two")


class PcSide(unittest.TestCase):
    def test_the_pc_logs_and_names_the_flaky_targets_last(self):
        import importlib.util
        spec = importlib.util.spec_from_file_location("hangar_rbuild", os.path.join(os.path.dirname(HERE), "hangar_rbuild.py"))
        rbuild = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(rbuild)
        steps = [{"name": "test", "code": 0, "flaky": [{"target": "-p a --lib", "tests": ["t::x"]}]}]
        with tempfile.TemporaryDirectory() as d:
            rbuild.STATE = d
            err = io.StringIO()
            with contextlib.redirect_stderr(err):
                rbuild.report_flaky("/w/one", steps)
                rbuild.report_flaky("/w/one", [{"name": "test", "code": 0}])
            with open(os.path.join(d, "flaky.jsonl")) as f:
                rows = [json.loads(line) for line in f]
        self.assertEqual([(r["worktree"], r["target"], r["tests"]) for r in rows], [("/w/one", "-p a --lib", ["t::x"])])
        self.assertEqual(err.getvalue().count("flaky under load: -p a --lib — t::x"), 1)
        self.assertFalse(os.path.exists(os.path.join(os.path.dirname(HERE), "vm", "__pycache__", "flaky.cpython-%d%d.pyc" % sys.version_info[:2])))


if __name__ == "__main__":
    unittest.main()
