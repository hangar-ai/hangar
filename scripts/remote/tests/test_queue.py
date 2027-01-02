"""The runs that wait for a lane of the build machine take it in order: a release, then a delivery's check, then the longest
wait. One that is gone or held keeps nobody waiting, and a remote.py of before, which knows no queue, works beside them. No
machine needed: the box's side runs here, in a folder."""

import fcntl
import os
import signal
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE / "vm"))
sys.dont_write_bytecode = True
import remote  # noqa: E402

# A run that waits for a lane, writes its name down once it has it, and gives it back.
RUN = """
import os, sys, time
sys.dont_write_bytecode = True
sys.path.insert(0, os.environ["BOX_VM"])
import remote
hb, name, first, count = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
remote.LANES, remote.STATE, remote.QUEUE_LOOK_S = hb + "/lanes", hb + "/state", 0.05
lane, lock = remote.acquire(count, name, first=first)
with open(hb + "/took", "a") as f:
    f.write(f"{name}:{lane}\\n")
time.sleep(0.2)
"""


def soon(what, seconds=15):
    until = time.time() + seconds
    while time.time() < until:
        if what():
            return True
        time.sleep(0.02)
    return False


class Turn(unittest.TestCase):
    def test_a_release_then_a_check_then_the_rest(self):
        self.assertEqual(remote.turn({"kind": "release", "key": "hangar-1"}), 0)
        self.assertEqual(remote.turn({"kind": "cargo", "key": "release-3.10-1"}), 0)
        self.assertEqual([remote.turn({"kind": kind, "key": "w"}) for kind in ("check", "check part")], [1, 1])
        self.assertEqual(remote.turn({"kind": "cargo", "key": "w"}), 2)
        self.assertEqual(remote.turn({}), 2)


@unittest.skipUnless(sys.platform == "linux", "the box is a Linux machine")
class Queue(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.hb = Path(folder.name)
        (self.hb / "lanes").mkdir()
        (self.hb / "run.py").write_text(RUN)
        self.held = {}

    def hold(self, lane):
        """As a run of any remote.py that has this lane: its lock, and nothing else."""
        f = open(self.hb / f"lanes/{lane}.lock", "a", encoding="utf-8")
        self.addCleanup(f.close)
        fcntl.flock(f, fcntl.LOCK_EX)
        self.held[lane] = f

    def waits(self, name, first=2, count=1):
        """A run that waits, once it is in the queue."""
        before = len(self.queue())
        proc = subprocess.Popen([sys.executable, str(self.hb / "run.py"), str(self.hb), name, str(first), str(count)],
                                env={**os.environ, "BOX_VM": str(HERE / "vm")}, stderr=subprocess.DEVNULL)
        self.addCleanup(self.end, proc)
        self.assertTrue(soon(lambda: len(self.queue()) > before))
        return proc

    @staticmethod
    def end(proc):
        if proc.poll() is None:
            proc.kill()
        proc.wait()

    def queue(self):
        try:
            return [name for name in os.listdir(self.hb / "lanes/queue") if not name.startswith(".")]
        except OSError:
            return []

    def took(self):
        try:
            return (self.hb / "took").read_text().split()
        except OSError:
            return []

    def test_the_lane_goes_to_each_in_its_turn(self):
        self.hold(0)
        for name, first in [("one", 2), ("two", 2), ("check", 1), ("three", 2), ("release", 0)]:
            self.waits(name, first)
        self.held[0].close()
        self.assertTrue(soon(lambda: len(self.took()) == 5), self.took())
        self.assertEqual(self.took(), ["release:0", "check:0", "one:0", "two:0", "three:0"])
        self.assertTrue(soon(lambda: not self.queue()), "nobody left in the queue")

    def test_a_run_that_is_gone_or_held_keeps_nobody_waiting(self):
        self.hold(0)
        gone, held = self.waits("gone"), self.waits("held")
        self.waits("next")
        gone.kill()
        gone.wait()
        held.send_signal(signal.SIGSTOP)
        self.held[0].close()
        self.assertTrue(soon(self.took))
        self.assertEqual(self.took(), ["next:0"])
        held.send_signal(signal.SIGCONT)
        self.assertTrue(soon(lambda: self.took() == ["next:0", "held:0"]), self.took())

    def test_one_that_may_use_more_lanes_does_not_wait_behind_one_that_may_not(self):
        self.hold(0)
        self.hold(1)
        self.waits("small", count=1)
        self.waits("large", count=2)
        self.held[1].close()
        self.assertTrue(soon(self.took))
        self.assertEqual(self.took(), ["large:1"])

    def test_a_run_of_before_takes_the_lane_it_finds_and_the_queue_goes_on(self):
        self.hold(0)
        self.waits("one")
        self.held[0].close()
        # What an older remote.py does: the lock, in no order.
        with open(self.hb / "lanes/0.lock", "a", encoding="utf-8") as lane:
            fcntl.flock(lane, fcntl.LOCK_EX)
            already = self.took()
            time.sleep(0.3)
            self.assertEqual(self.took(), already)
        self.assertTrue(soon(lambda: self.took() == ["one:0"]))


if __name__ == "__main__":
    unittest.main()
