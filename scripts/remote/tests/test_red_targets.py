"""What a red check tells Hangar (`hangar-check: ...`), and its targets run alone when Hangar gives them back
(HANGAR_CHECK_ONLY). The two sides run here as they are, the PC's and the box's, with a cargo that fails as told."""

import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import test_programs

HERE = Path(__file__).resolve().parents[1]
# Whatever room this computer has left is not what is tested.
os.environ.update(HANGAR_RBUILD_MIN_FREE="0", HANGAR_RBUILD_MIN_FREE_PCT="0")

# The box's side on a folder of its own instead of /root/hb.
BOX = """
import os, sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.environ["BOX_VM"])
import remote
hb = os.environ["BOX_HB"]
for name, path in {"HB": hb, "LANES": hb + "/lanes", "STATE": hb + "/state", "SEED": hb + "/seed", "SEED_OUT": hb + "/seed-out",
                   "RUNTIME_DIR": hb + "/runtime"}.items():
    setattr(remote, name, path)
remote.together.REST_ENDS_S = 0.1
remote.rustc_version = lambda: "rustc of the tests"
remote.base_env = lambda color="never": dict(os.environ)
sys.exit(remote.run(sys.argv[1]))
"""

# The PC's side as `rbuild check` starts it, its machine a folder.
PC = """
import importlib.util, os, shutil, sys
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("rbuild", os.environ["PC_RBUILD"])
rbuild = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rbuild)
state = os.environ["PC_STATE"]
rbuild.STATE, rbuild.EVENTS, rbuild.POOL = state, state + "/events.jsonl", 1
rbuild.toplevel = lambda: state
rbuild.file_list = lambda top: (os.environ.get("FILES", "").split(), [])  # already in the lane
rbuild.content_tree = lambda top: None
rbuild.clean_head = lambda top: "abc"
rbuild.worktree_key = lambda top: "tests"
rbuild.ensure_instance = lambda what: {"id": 7, "host": "box", "port": 22, "label": "hangar-rbuild", "down_cost": 0}
rbuild.set_label = rbuild.spawn = lambda *a: None
rbuild.seed_stale = lambda *a: False
rbuild.CHECK_STEPS = [s for s in rbuild.CHECK_STEPS if s["argv"][:2] == ["cargo", "test"]]
def rsync(m, args, what):
    if what == "file list":
        shutil.copy(args[0], args[1].split(":", 1)[1])
    return 0, 0
rbuild.rsync = rsync
sys.exit(rbuild.main(sys.argv[1:]))
"""

# Fails the targets of RED (a comma between them) wherever they run, as cargo says it; NONE names what does not exist.
CARGO = r'''
import json, os, sys
args = sys.argv[1:]
with open(os.environ["CALLS"], "a") as f:
    f.write(json.dumps(args) + "\n")
red = [t for t in os.environ.get("RED", "").split(",") if t]
line = " ".join(args)
if os.environ.get("NONE"):
    print("error: no test target named `t` in `b` package", file=sys.stderr)
    sys.exit(101)
headless = "--no-default-features" in args
failed = [t[2:] if t.startswith("h:") else t for t in red if t.startswith("h:") == headless]
if "--workspace" not in args and not headless or "--lib" in args or "--test" in args:
    failed = [t for t in failed if t in line]
if failed:
    for t in failed:
        print("running 1 test\nfailures:\n    a::b\n\ntest result: FAILED. 0 passed; 1 failed")
        print("error: test failed, to rerun pass `%s`" % t, file=sys.stderr)
    print("error: %d target%s failed:" % (len(failed), "s" if len(failed) > 1 else ""), file=sys.stderr)
    for t in failed:
        print("    `%s`" % t, file=sys.stderr)
    sys.exit(101)
print("test result: ok. 1 passed; 0 failed")
'''

LIB, OTHER = "-p hangar-core --lib", "-p hangar-app --test local_folder_checks"


@unittest.skipUnless(sys.platform == "linux", "the box is a Linux machine")
class RedTargets(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.dir = Path(folder.name)
        (self.dir / "hb/lanes").mkdir(parents=True)
        (self.dir / "bin").mkdir()
        (self.dir / "pc").mkdir()
        (self.dir / "box.py").write_text(BOX)
        (self.dir / "pc.py").write_text(PC)
        self.program("cargo", f"#!{sys.executable}\n{CARGO}")
        self.program("ssh", f'#!/bin/sh\nfor last; do :; done\nset -- $last\nexec "{sys.executable}" "{self.dir}/box.py" "$4"\n')

    def program(self, name, text):
        path = self.dir / "bin" / name
        path.write_text(text)
        path.chmod(0o755)

    def check(self, only=None, **env):
        """-> (exit code, the lines for Hangar, the cargo commands run)"""
        calls = self.dir / "calls"
        calls.unlink(missing_ok=True)
        env = {**os.environ, "PATH": f"{self.dir}/bin:{os.environ['PATH']}", "BOX_VM": str(HERE / "vm"), "BOX_HB": str(self.dir / "hb"),
               "PC_RBUILD": str(HERE / "hangar_rbuild.py"), "PC_STATE": str(self.dir / "pc"), "CALLS": str(calls),
               "HANGAR_TESTS_AT_ONCE": "1", **env}  # CARGO starts no program: the step runs cargo's way
        env.pop("HANGAR_CHECK_ONLY", None)
        if only is not None:
            env["HANGAR_CHECK_ONLY"] = "\n".join(only)
        done = subprocess.run([sys.executable, str(self.dir / "pc.py"), "check"], env=env, stdin=subprocess.DEVNULL, text=True,
                              stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=60)
        self.said = done.stdout
        ran = [json.loads(line) for line in calls.read_text().splitlines()] if calls.exists() else []
        return done.returncode, [line for line in done.stdout.splitlines() if line.startswith("hangar-check: ")], ran

    def passed(self):
        return (self.dir / "pc" / "passed.json").exists()

    def test_a_red_check_names_what_failed_twice_last_and_says_it_takes_it_back(self):
        code, lines, _ = self.check(RED=f"{LIB},{OTHER}")
        self.assertEqual(code, 101, self.said)
        self.assertEqual(lines, [f"hangar-check: failed twice: {LIB}", f"hangar-check: failed twice: {OTHER}",
                                 "hangar-check: takes HANGAR_CHECK_ONLY"])
        self.assertEqual(self.said.splitlines()[-3:], lines)

    def test_a_green_check_and_one_with_no_target_say_nothing(self):
        self.assertEqual(self.check()[:2], (0, []), self.said)
        self.assertTrue(self.passed())
        self.assertEqual(self.check(NONE="1")[:2], (101, []), self.said)

    def test_the_targets_given_back_run_alone_and_nothing_else(self):
        code, lines, ran = self.check(only=[LIB, OTHER], RED=OTHER)
        self.assertEqual(code, 101, self.said)
        self.assertEqual(lines, [f"hangar-check: failed twice: {OTHER}", "hangar-check: takes HANGAR_CHECK_ONLY"])
        lib = ["test", "-p", "hangar-core", "--lib", "--locked", "--no-fail-fast"]
        other = ["test", "-p", "hangar-app", "--test", "local_folder_checks", "--locked", "--no-fail-fast"]
        self.assertEqual(ran, [lib, other, other])  # the one that fails, once more

    def test_the_same_with_a_cargo_that_starts_the_programs(self):
        """As on a build machine: cargo only notes the programs, and vm/flaky.py starts them."""
        self.program("cargo", test_programs.CARGO)
        lane, ran = self.dir / "hb/lanes/0", self.dir / "ran"
        programs = [["hangar-core", "lib", "core", "core", "--lib"], ["hangar-app", "bin", "hangar-ai", "ai", "--bin hangar-ai"],
                    ["hangar-app", "test", "local_folder_checks", "checks", "--test local_folder_checks"]]
        for package, _, _, script, _ in programs:
            (lane / "src" / package).mkdir(parents=True, exist_ok=True)
            (lane / "src" / package / "Cargo.toml").touch()
            red = "exit 101" if script == "checks" else "exit 0"
            (lane / "src" / script).write_text(f'#!/bin/sh\n[ "$1" = --list ] && {{ echo "a::b: test"; exit 0; }}\necho {script} >> "{ran}"\n{red}\n')
            (lane / "src" / script).chmod(0o755)
        (lane / "src/programs.json").write_text(json.dumps(programs))
        times, env = self.dir / "hb/state/test-times.json", {"HANGAR_TESTS_AT_ONCE": "", "CARGO_TARGET_DIR": str(self.dir / "target"),
                                                                "FILES": "programs.json core ai checks hangar-core/Cargo.toml hangar-app/Cargo.toml"}

        # A whole check: every program, the red one once more, and the times of the green ones.
        code, lines, _ = self.check(**env)
        self.assertEqual((code, lines), (101, [f"hangar-check: failed twice: {OTHER}", "hangar-check: takes HANGAR_CHECK_ONLY"]), self.said)
        self.assertEqual(ran.read_text().split()[-1], "checks", "once more, last")
        whole = json.loads(times.read_text())
        self.assertNotIn(OTHER, whole)

        # What it named, and a green one: those two alone, the red one once more. No time of it is kept, no commit vouched for.
        ran.unlink()
        code, lines, _ = self.check(only=[LIB, OTHER], **env)
        self.assertEqual((code, lines), (101, [f"hangar-check: failed twice: {OTHER}", "hangar-check: takes HANGAR_CHECK_ONLY"]), self.said)
        self.assertEqual(ran.read_text().split(), ["core", "checks", "checks"])
        self.assertIn(f"[rbuild-box] failed twice, alone too: {OTHER}\n", self.said)
        self.assertNotIn("one after the other, as cargo does", self.said)
        self.assertEqual(json.loads(times.read_text()), whole)
        self.assertEqual(self.check(only=[LIB], **env)[:2], (0, []), self.said)
        self.assertEqual(json.loads(times.read_text()), whole)
        self.assertFalse(self.passed())

        # Given back, it fails once more under the load, then passes alone: green, and its test is named.
        (lane / "src/checks").write_text(f"""#!/bin/sh
[ -e {self.dir}/again ] && exit 0
touch {self.dir}/again
printf 'running 1 test\\ntest a::b ... FAILED\\n\\nfailures:\\n    a::b\\n\\ntest result: FAILED. 0 passed; 1 failed\\n'
exit 101
""")
        self.assertEqual(self.check(only=[OTHER], **env)[:2], (0, []), self.said)
        self.assertIn(f"[rbuild-box] flaky under load: {OTHER} — a::b\n", self.said)
        self.assertEqual(json.loads(times.read_text()), whole)

    def test_green_alone_vouches_for_no_commit(self):
        self.assertEqual(self.check(only=[LIB])[:2], (0, []), self.said)
        self.assertFalse(self.passed())

    def test_a_target_of_another_step_comes_back_with_that_steps_flags(self):
        code, lines, _ = self.check(RED=f"h:{LIB}")
        self.assertEqual((code, lines[0]), (101, f"hangar-check: failed twice: test core headless: {LIB}"), self.said)
        asked = lines[0].removeprefix("hangar-check: failed twice: ")
        code, lines, ran = self.check(only=[asked], RED=f"h:{LIB}")
        self.assertEqual((code, lines[0]), (101, f"hangar-check: failed twice: {asked}"), self.said)
        self.assertTrue(all("--no-default-features" in argv for argv in ran), ran)

    def test_a_target_that_is_not_there_is_red_and_names_nothing(self):
        self.assertEqual(self.check(only=[LIB], NONE="1")[:2], (101, []), self.said)

    def test_what_is_no_target_is_refused_and_never_run(self):
        for asked in ("--config x", f"{LIB} -- --ignored", "-p $(touch x)", "-p", "clippy: --lib", "no such step: --lib",
                      "-p a --lib --target-dir /tmp"):
            code, lines, ran = self.check(only=[asked])
            self.assertEqual((code, lines, ran), (2, [], []), asked)


if __name__ == "__main__":
    unittest.main()
