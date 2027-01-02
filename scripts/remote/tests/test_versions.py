"""Worktrees with different versions of scripts/remote/vm on one build machine at the same time: each run keeps the scripts it was
started with. The machine is a folder of this computer, and ssh a shell in it."""
import contextlib
import importlib.util
import io
import os
import shutil
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

HERE = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


# A run as remote.py's: it reads its other scripts one after the other as it goes, minutes apart.
REMOTE = '''
import os, sys, time
here = os.path.dirname(os.path.abspath(__file__))
if sys.argv[1] == "run":
    import together
    open(sys.argv[2] + ".began", "w").close()
    while not os.path.exists(sys.argv[2] + ".go"):
        time.sleep(0.02)
    print(together.said())
'''
NEW = {"remote.py": REMOTE, "together.py": "def said():\n    import flaky\n    return flaky.built()\n", "flaky.py": "def built(): return 'new'\n",
       "rustc-threads.sh": "wrapper\n", "watchdog.sh": "sleep 0\n", "provision.sh": "\n"}
OLD = {**NEW, "flaky.py": "def whole():\n    return 'old'\n",
       "together.py": "def said():\n    import flaky\n    return flaky.whole()\n"}


def before(rbuild, m):
    """What a worktree from before this does (ensure_tools as it was): one folder for all."""
    with contextlib.suppress(OSError):
        if Path(rbuild.BOX, "bin/.hash").read_text().strip() == rbuild.vm_hash():
            return
    rbuild.rsync(m, ["-r", "--chmod=F755", rbuild.VM_DIR + "/", f"root@h:{rbuild.BOX}/bin/"], "box scripts")
    Path(rbuild.BOX, "bin/.hash").write_text(rbuild.vm_hash())


@unittest.skipUnless(sys.platform == "linux" and shutil.which("rsync"), "the box is a Linux machine with rsync")
class Versions(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.dir = Path(folder.name).resolve()
        self.box = self.dir / "box"
        self.box.mkdir()

    def worktree(self, name, scripts):
        """The PC's side of a worktree whose box scripts are these."""
        vm = self.dir / name
        vm.mkdir()
        for file, text in scripts.items():
            (vm / file).write_text(text)
        rbuild = load("rbuild_" + name, HERE / "hangar_rbuild.py")

        def ssh(_m, command, timeout=None, data=None):
            return subprocess.run(["bash", "-c", command], capture_output=True, text=True, timeout=timeout)

        def rsync(_m, args, what):
            subprocess.run(["rsync", *(a.replace("root@h:", "") for a in args)], check=True)

        for key, value in {"VM_DIR": str(vm), "BOX": str(self.box), "ssh": ssh, "rsync": rsync}.items():
            setattr(rbuild, key, value)
        return rbuild

    def ready(self, rbuild):
        Path(self.box, "state").mkdir(exist_ok=True)
        Path(self.box, "state/provisioned").write_text(rbuild.provision_hash())
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            rbuild.ensure_tools({"host": "h"})

    def begin(self, name, command):
        run = subprocess.Popen(["bash", "-c", command], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        self.addCleanup(run.stdout.close)
        self.addCleanup(run.kill)
        until = time.time() + 20
        while not (self.dir / (name + ".began")).exists() and time.time() < until:
            time.sleep(0.02)
        return run

    def end(self, name, run):
        (self.dir / (name + ".go")).touch()
        return run.communicate(timeout=20)[0].strip().splitlines()[-1]

    def test_two_versions_at_once_each_keep_their_own_and_a_worktree_from_before_its_folder(self):
        a, b, c = self.worktree("a", NEW), self.worktree("b", OLD), self.worktree("c", OLD)
        self.ready(a)
        first = self.begin("one", a.box_script(f"run {self.dir}/one"))
        self.ready(b)
        second = self.begin("two", b.box_script(f"run {self.dir}/two"))
        before(c, {"host": "h"})
        third = self.begin("three", f"python3 {self.box}/bin/remote.py run {self.dir}/three")
        self.ready(self.worktree("d", {**NEW, "flaky.py": "def built(): return 'newer'\n"}))
        self.assertEqual([self.end("one", first), self.end("two", second), self.end("three", third)], ["new", "old", "old"])

    def test_what_went_wrong_when_they_shared_one(self):
        """The same with one folder for all: what this is for."""
        a, b = self.worktree("a", NEW), self.worktree("b", OLD)
        before(a, {"host": "h"})
        first = self.begin("one", f"python3 {self.box}/bin/remote.py run {self.dir}/one")
        before(b, {"host": "h"})
        self.assertIn("has no attribute", self.end("one", first))

    def test_the_same_version_goes_once_and_from_two_worktrees_too(self):
        a, b = self.worktree("a", NEW), self.worktree("b", NEW)
        self.ready(a)
        with mock.patch.object(b, "rsync", side_effect=AssertionError("sent again")):
            self.ready(b)
        a.send_tools({"host": "h"})  # both had seen that it was not there
        self.assertEqual(os.listdir(self.box / "v"), [a.vm_hash()])

    def test_a_worktree_from_before_finds_its_folder_as_it_left_it(self):
        old, new = self.worktree("a", OLD), self.worktree("b", NEW)
        before(old, {"host": "h"})
        self.ready(new)
        with mock.patch.object(old, "rsync", side_effect=AssertionError("sent again")):
            before(old, {"host": "h"})
        self.assertIn("whole", (self.box / "bin/flaky.py").read_text())

    def test_a_new_machine_has_its_watchdog_and_the_wrapper_where_all_versions_look_for_them(self):
        self.ready(self.worktree("a", NEW))
        self.assertEqual(sorted(os.listdir(self.box / "bin")), ["rustc-threads.sh", "watchdog.sh"])

    def test_scripts_that_change_while_they_are_sent_are_sent_again(self):
        a = self.worktree("a", NEW)
        send, sent = a.rsync, []

        def rsync(m, args, what):
            send(m, args, what)
            sent.append(what)
            if len(sent) == 1:
                (self.dir / "a/flaky.py").write_text("def built(): return 'saved meanwhile'\n")

        a.rsync = rsync
        self.ready(a)
        self.assertEqual(len(sent), 2)
        self.assertIn("meanwhile", (self.box / "v" / a.vm_hash() / "bin/flaky.py").read_text())

    def test_a_watchdog_from_before_sees_a_run(self):
        """watchdog.sh of a machine that is up: `pgrep -f '/root/hb/bin/remote.py (run|seed-out)'`."""
        a = self.worktree("a", NEW)
        self.ready(a)
        run = self.begin("one", a.box_script(f"run {self.dir}/one"))
        pids = subprocess.run(["pgrep", "-f", "/root/hb/bin/remote.py (run|seed-out)"], capture_output=True, text=True).stdout.split()
        self.assertTrue({str(run.pid)} <= set(pids) or any(self.child_of(p, run.pid) for p in pids), pids)
        self.assertEqual(self.end("one", run), "new")

    @staticmethod
    def child_of(pid, parent):
        with contextlib.suppress(OSError):
            return Path("/proc", pid, "stat").read_text().rpartition(")")[2].split()[1] == str(parent)
        return False

    def test_a_version_goes_after_a_day_unless_it_is_asked_for_or_runs(self):
        with mock.patch.object(sys, "path", [str(HERE / "vm"), *sys.path]):
            remote = load("remote_versions", HERE / "vm" / "remote.py")
        a, b = self.worktree("a", NEW), self.worktree("b", OLD)
        self.ready(a)
        self.ready(b)
        tools, gone = self.box / "v", "0" * 16
        (tools / gone / "bin").mkdir(parents=True)
        (tools / ".new-1").mkdir()
        day = time.time() - 25 * 3600
        for name in os.listdir(tools):
            os.utime(tools / name, (day, day))
        run = self.begin("one", a.box_script(f"run {self.dir}/one"))
        self.ready(b)  # asks for its own
        with mock.patch.object(remote, "TOOLS", str(tools)):
            remote.old_tools()
        self.assertEqual(sorted(os.listdir(tools)), sorted([a.vm_hash(), b.vm_hash()]))
        self.assertEqual(self.end("one", run), "new")
        os.utime(tools / a.vm_hash(), (day, day))
        with mock.patch.object(remote, "TOOLS", str(tools)):
            remote.old_tools()
        self.assertEqual(os.listdir(tools), [b.vm_hash()])


if __name__ == "__main__":
    unittest.main()
