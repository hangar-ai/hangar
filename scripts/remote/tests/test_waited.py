"""A run that waited for its lane sends the worktree as it is when the lane comes, not as it was when it was asked: a file
added meanwhile goes, one that left is not looked for."""

import fcntl
import subprocess
import sys
import unittest

import test_stop

PC = test_stop.PC.replace("rbuild.file_list = lambda top: ([], [])",
                          "rbuild.file_list = lambda top: (sorted(os.listdir(state + '/tree')), [])")


@unittest.skipUnless(sys.platform == "linux", "the box is a Linux machine")
class Waited(unittest.TestCase):
    setUp, program = test_stop.Stop.setUp, test_stop.Stop.program  # the same machine in a folder
    end_all, pids = test_stop.Stop.end_all, test_stop.Stop.pids

    def test_what_changed_while_it_waited_is_sent(self):
        (self.dir / "pc.py").write_text(PC)
        tree = self.dir / "pc/tree"
        tree.mkdir()
        (tree / "left").touch()
        with open(self.dir / "hb/lanes/0.lock", "a", encoding="utf-8") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            run = subprocess.Popen([sys.executable, str(self.dir / "pc.py"), "true"], env={**self.env, "HANGAR_RBUILD_LANES": "1"},
                                   stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
            waits = ""
            while "waiting" not in waits:
                line = run.stdout.readline()
                self.assertTrue(line, waits)
                waits += line
            (tree / "left").unlink()
            (tree / "added").touch()
        said, _ = run.communicate(timeout=30)
        self.assertEqual(run.returncode, 0, waits + said)
        self.assertEqual((self.dir / "hb/lanes/0.files").read_text().split("\0"), ["added"])

