"""A run whose call is gone stops on the build machine too, with everything it started; a call that never said it would
keep its stdin open is served as before. No machine and no cargo needed: the box's side runs here, in a folder."""

import base64
import fcntl
import json
import os
import signal
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

import test_programs

HERE = Path(__file__).resolve().parents[1]
# Whatever room this computer has left is not what is tested.
os.environ.update(HANGAR_RBUILD_MIN_FREE="0", HANGAR_RBUILD_MIN_FREE_PCT="0")

# The box's side on a folder of its own instead of /root/hb. `BOX_OLD`: as a remote.py that knows nothing of "watch_stdin".
BOX = """
import base64, json, os, sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.environ["BOX_VM"])
import remote
hb = os.environ["BOX_HB"]
for name, path in {"HB": hb, "LANES": hb + "/lanes", "STATE": hb + "/state", "SEED": hb + "/seed", "SEED_OUT": hb + "/seed-out",
                   "RUNTIME_DIR": hb + "/runtime"}.items():
    setattr(remote, name, path)
remote.together.REST_ENDS_S = 0.3
remote.rustc_version = lambda: "rustc of the tests"
remote.base_env = lambda color="never": dict(os.environ)
payload = json.loads(base64.b64decode(sys.argv[1]))
if os.environ.get("BOX_OLD"):
    payload.pop("watch_stdin", None)
sys.exit(remote.run(base64.b64encode(json.dumps(payload).encode()).decode()))
"""

# The PC's side, its machine a folder: its `ssh` starts the program above with the same pipes.
PC = """
import importlib.util, os, shutil, sys
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("rbuild", os.environ["PC_RBUILD"])
rbuild = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rbuild)
state = os.environ["PC_STATE"]
rbuild.STATE, rbuild.EVENTS = state, state + "/events.jsonl"
rbuild.toplevel = lambda: state
rbuild.file_list = lambda top: ([], [])
rbuild.worktree_key = lambda top: "tests"
rbuild.ensure_instance = lambda what: {"id": 7, "host": "box", "port": 22, "label": "hangar-rbuild", "down_cost": 0}
rbuild.set_label = rbuild.spawn = lambda *a: None
rbuild.pool_place, rbuild.tried_machines = lambda: None, lambda: set()
def rsync(m, args, what):
    if what == "file list":
        shutil.copy(args[0], args[1].split(":", 1)[1])
    return 0, 0
rbuild.rsync = rsync
sys.exit(rbuild.remote_run("cargo", [{"name": "step", "argv": ["sh", "-c", sys.argv[1]]}]))
"""

# A step with a child that a polite stop does not end; both note who they are.
STUBBORN = "(trap '' TERM; echo $(exec sh -c 'echo $PPID') >> pids; while :; do sleep 0.1; done) & echo $$ >> pids; wait"

# cargo: its first call fails one target as under load, its second one never ends.
CARGO = """#!/bin/sh
if [ -e called ]; then echo $$ >> pids; sleep 60 & wait; exit 0; fi
touch called
echo "running 1 test"
echo "error: test failed, to rerun pass \\`-p a --lib\\`" >&2
echo "error: 1 target failed:" >&2
echo "    \\`-p a --lib\\`" >&2
exit 101
"""


def alive(pid):
    try:
        with open(f"/proc/{pid}/stat", encoding="utf-8") as f:
            return f.read().rsplit(")", 1)[1].split()[0] != "Z"
    except OSError:
        return False


def soon(what, seconds=15):
    until = time.time() + seconds
    while time.time() < until:
        if what():
            return True
        time.sleep(0.05)
    return False


@unittest.skipUnless(sys.platform == "linux", "the box is a Linux machine")
class Stop(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        self.addCleanup(folder.cleanup)
        self.dir = Path(folder.name)
        self.src = self.dir / "hb/lanes/0/src"
        (self.dir / "hb/lanes").mkdir(parents=True)
        (self.dir / "hb/lanes/0.files").touch()
        (self.dir / "bin").mkdir()
        (self.dir / "pc").mkdir()
        (self.dir / "box.py").write_text(BOX)
        (self.dir / "pc.py").write_text(PC)
        self.program("cargo", CARGO)
        self.program("ssh", f'#!/bin/sh\nfor last; do :; done\nset -- $last\nexec "{sys.executable}" "{self.dir}/box.py" "$4"\n')
        self.env = {**os.environ, "PATH": f"{self.dir}/bin:{os.environ['PATH']}", "BOX_VM": str(HERE / "vm"), "BOX_HB": str(self.dir / "hb"),
                    "PC_RBUILD": str(HERE / "hangar_rbuild.py"), "PC_STATE": str(self.dir / "pc")}
        self.addCleanup(self.end_all)

    def program(self, name, text):
        path = self.dir / "bin" / name
        path.write_text(text)
        path.chmod(0o755)

    def end_all(self):
        for pid in self.pids():
            if alive(pid):
                os.kill(pid, signal.SIGKILL)

    def start(self, argv, **env):
        proc = subprocess.Popen([sys.executable, *argv], env={**self.env, **env}, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                stderr=subprocess.DEVNULL)
        self.addCleanup(self.let_go, proc)
        return proc

    @staticmethod
    def let_go(proc):
        if proc.poll() is None:
            proc.kill()
            proc.wait()
        proc.stdin.close()
        proc.stdout.close()

    def box(self, step, **payload):
        """The box's side, told "go"."""
        payload = {"key": "k", "lanes": 1, "steps": [{"name": "step", "argv": step}], **payload}
        proc = self.start([str(self.dir / "box.py"), base64.b64encode(json.dumps(payload).encode()).decode()])
        proc.stdin.write(b"go\n")
        proc.stdin.flush()
        return proc

    def pids(self):
        try:
            return [int(x) for x in (self.src / "pids").read_text().split()]
        except OSError:
            return []

    def lane_is_free(self):
        return subprocess.run(["flock", "-n", str(self.dir / "hb/lanes/0.lock"), "true"]).returncode == 0

    def journal(self):
        try:
            return [json.loads(line) for line in (self.dir / "pc/events.jsonl").read_text().splitlines()]
        except OSError:
            return []

    def test_a_call_that_closes_its_stdin_after_go_has_its_run_to_the_end(self):
        proc = self.box(["sh", "-c", "echo $$ > pids; sleep 1; touch done"])
        proc.stdin.close()
        self.assertEqual(proc.wait(20), 0)
        self.assertTrue((self.src / "done").exists())

    def test_the_end_of_a_watched_stdin_stops_the_step_with_all_it_started(self):
        proc = self.box(["sh", "-c", STUBBORN], watch_stdin=True)
        self.assertTrue(soon(lambda: len(self.pids()) == 2))
        self.assertFalse(self.lane_is_free())
        proc.stdin.close()
        t0 = time.time()
        self.assertEqual(proc.wait(20), 128 + signal.SIGTERM)
        self.assertLess(time.time() - t0, 6, "not the ten seconds the step itself has")
        self.assertEqual([pid for pid in self.pids() if alive(pid)], [])
        self.assertTrue(self.lane_is_free())

    def test_a_watched_run_that_nobody_leaves_goes_to_its_end(self):
        proc = self.box(["sh", "-c", "sleep 0.3; exit 3"], watch_stdin=True)
        self.assertEqual(proc.wait(20), 3)
        self.assertIn(b'"code": 3', proc.stdout.read())

    def test_the_second_run_of_a_target_that_failed_is_stopped_too(self):
        self.env["HANGAR_TESTS_AT_ONCE"] = "1"  # cargo's way: its second call is that run
        proc = self.box(["cargo", "test"], watch_stdin=True)
        self.assertTrue(soon(lambda: len(self.pids()) == 1), "the target runs again")
        proc.stdin.close()
        self.assertEqual(proc.wait(20), 128 + signal.SIGTERM)
        self.assertEqual([pid for pid in self.pids() if alive(pid)], [])

    def test_test_programs_that_run_side_by_side_are_all_stopped_with_what_they_started(self):
        self.program("cargo", test_programs.CARGO)
        (self.src / "a").mkdir(parents=True)
        for name in ("one", "two", "three"):
            (self.src / name).write_text(f"#!/bin/sh\ncd {self.src}\n{STUBBORN}\n")
            (self.src / name).chmod(0o755)
        (self.src / "programs.json").write_text(json.dumps([["a", "test", n, n, f"--test {n}"] for n in ("one", "two", "three")]))
        (self.src / "a/Cargo.toml").touch()
        (self.dir / "hb/lanes/0.files").write_text("\0".join(("one", "two", "three", "programs.json", "a/Cargo.toml")))
        self.env.update(HANGAR_TESTS_AT_ONCE="3", CARGO_TARGET_DIR=str(self.dir / "target"))
        proc = self.box(["cargo", "test", "--workspace"], watch_stdin=True)
        self.assertTrue(soon(lambda: len(self.pids()) == 6), "three programs and the child of each")
        proc.stdin.close()
        self.assertEqual(proc.wait(20), 128 + signal.SIGTERM)
        self.assertEqual([pid for pid in self.pids() if alive(pid)], [])
        self.assertTrue(self.lane_is_free())

    def test_a_call_gone_while_it_waits_for_a_lane_waits_no_more(self):
        lane = open(self.dir / "hb/lanes/0.lock", "a", encoding="utf-8")
        self.addCleanup(lane.close)
        fcntl.flock(lane, fcntl.LOCK_EX)
        waits, before = self.box(["true"], watch_stdin=True), self.box(["true"])
        waits.stdin.close()
        before.stdin.close()
        self.assertEqual(waits.wait(20), 75)
        self.assertIsNone(before.poll(), "one that never said so waits as it did")

    def test_a_killed_call_stops_its_run_and_the_next_one_journals_it(self):
        call = self.start([str(self.dir / "pc.py"), STUBBORN])
        self.assertTrue(soon(lambda: len(self.pids()) == 2))
        call.kill()
        self.assertTrue(soon(lambda: not any(map(alive, self.pids())) and self.lane_is_free()))
        self.assertEqual(self.journal(), [])
        for _ in range(2):
            self.assertEqual(self.start([str(self.dir / "pc.py"), "exit 0"]).wait(20), 0)
        stopped, *others = self.journal()
        self.assertTrue(stopped["stopped"])
        self.assertEqual((stopped["event"], stopped["lane"], stopped["argv"]), ("build", 0, ["sh", "-c", STUBBORN]))
        self.assertNotIn("code", stopped)
        self.assertNotIn("lost", stopped)
        self.assertEqual([(line.get("stopped"), line["code"]) for line in others], [(None, 0), (None, 0)])

    def test_an_interrupted_call_stops_its_run_and_journals_it(self):
        call = self.start([str(self.dir / "pc.py"), STUBBORN])
        self.assertTrue(soon(lambda: len(self.pids()) == 2))
        call.send_signal(signal.SIGINT)
        self.assertEqual(call.wait(20), 130)
        self.assertEqual([pid for pid in self.pids() if alive(pid)], [])
        (line,) = self.journal()
        self.assertEqual((line["stopped"], line["lane"]), (True, 0))

    def test_a_box_of_before_serves_a_call_that_keeps_its_stdin_open(self):
        call = self.start([str(self.dir / "pc.py"), "exit 4"], BOX_OLD="1")
        self.assertEqual(call.wait(20), 4)
        call = self.start([str(self.dir / "pc.py"), "echo $$ > pids; sleep 1; touch done"], BOX_OLD="1")
        self.assertTrue(soon(lambda: self.pids()))
        call.kill()
        self.assertTrue(soon(lambda: (self.src / "done").exists()), "only not stopped")


if __name__ == "__main__":
    unittest.main()
