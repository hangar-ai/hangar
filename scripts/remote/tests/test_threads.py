"""A worktree's builds compile the workspace's crates with several threads each; a release's never do."""

import os
import shutil
import stat
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.dont_write_bytecode = True
VM = Path(__file__).resolve().parents[1] / "vm"
sys.path.insert(0, str(VM))
import remote  # noqa: E402


class Threads(unittest.TestCase):
    def test_a_worktrees_runs_have_the_wrapper(self):
        for kind in ("cargo", "check", "check part"):
            with self.subTest(kind=kind):
                self.assertEqual(remote.threads_env({"kind": kind}), {"RUSTC_WORKSPACE_WRAPPER": remote.wrapper()})
                self.assertEqual(remote.threads_env({"kind": kind, "threads": ""}), remote.threads_env({"kind": kind}))

    def test_every_version_of_the_scripts_gives_the_same_path_while_the_wrapper_is_the_same(self):
        with tempfile.TemporaryDirectory() as box, mock.patch.object(remote, "HB", box):
            self.assertEqual(remote.wrapper(), str(VM / "rustc-threads.sh"), "none is shared yet")
            os.mkdir(box + "/bin")
            shared = Path(shutil.copy(VM / "rustc-threads.sh", box + "/bin"))
            self.assertEqual(remote.wrapper(), str(shared))
            shared.write_text("another version's")
            self.assertEqual(remote.wrapper(), str(VM / "rustc-threads.sh"))

    def test_a_release_and_a_run_that_says_no_do_not(self):
        self.assertEqual(remote.threads_env({"kind": "release"}), {})
        self.assertEqual(remote.threads_env({}), {})
        self.assertEqual(remote.threads_env({"kind": "check", "threads": "0"}), {})

    def test_the_wrapper_passes_every_argument_and_lets_no_unstable_feature_in(self):
        self.assertTrue(os.stat(VM / "rustc-threads.sh").st_mode & stat.S_IXUSR)
        with tempfile.TemporaryDirectory() as d:
            rustc = Path(d) / "rustc"
            rustc.write_text('#!/bin/bash\necho "$RUSTC_BOOTSTRAP"\nprintf "%s\\n" "$@"\n/usr/bin/env | grep ^CARGO_BIN_EXE_\nexit 7\n')
            rustc.chmod(0o755)
            r = subprocess.run([VM / "rustc-threads.sh", rustc, "--cfg", 'feature="a b"', "-"], capture_output=True, text=True,
                               env={**os.environ, "CARGO_BIN_EXE_hangar-box": "/a/hangar-box"})
        self.assertEqual(r.returncode, 7)
        self.assertEqual(r.stdout.splitlines(), ["1", "--cfg", 'feature="a b"', "-", "-Zthreads=8", "-Zallow-features=",
                                                 "CARGO_BIN_EXE_hangar-box=/a/hangar-box"])


if __name__ == "__main__":
    unittest.main()
