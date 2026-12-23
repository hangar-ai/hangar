"""The content a run is journaled with: the worktree's files as they are, never the worktree's own index."""

import importlib.util
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("rbuild_content", HERE / "hangar_rbuild.py")
rbuild = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rbuild)


class ContentTree(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        self.top = self.dir.name
        self.git("init", "-q", "-b", "main")
        self.write(".gitignore", "target\n")
        self.write("a.rs", "fn a() {}\n")
        self.git("add", "-A")
        self.git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "one")

    def git(self, *args):
        return subprocess.run(["git", "-C", self.top, *args], check=True, capture_output=True, text=True).stdout.strip()

    def write(self, name, text):
        (Path(self.top) / name).write_text(text)

    def test_a_clean_worktree_is_its_commit_s_tree(self):
        self.assertEqual(rbuild.content_tree(self.top), self.git("rev-parse", "HEAD^{tree}"))

    def test_an_edit_and_a_new_file_change_it_and_an_ignored_one_does_not(self):
        seen = [rbuild.content_tree(self.top)]
        self.write("target", "built")
        self.assertEqual(rbuild.content_tree(self.top), seen[0])
        self.write("a.rs", "fn a() { b() }\n")
        seen.append(rbuild.content_tree(self.top))
        self.write("b.rs", "fn b() {}\n")
        seen.append(rbuild.content_tree(self.top))
        self.assertEqual(len(set(seen)), 3)
        self.git("add", "-A")
        self.assertEqual(self.git("write-tree"), seen[2], "what `git add -A` would commit")

    def test_the_index_and_the_repository_gain_nothing(self):
        self.write("b.rs", "fn b() {}\n")
        index = (Path(self.top) / ".git/index").read_bytes()
        objects = self.git("count-objects")
        tree = rbuild.content_tree(self.top)
        self.assertEqual((Path(self.top) / ".git/index").read_bytes(), index)
        self.assertEqual(self.git("count-objects"), objects)
        self.assertNotEqual(subprocess.run(["git", "-C", self.top, "cat-file", "-e", tree], capture_output=True).returncode, 0)

    def test_an_edit_in_the_second_of_the_last_commit_is_seen(self):
        """Same size, same date to the second: git tells it from the index's own date, which the copy has to keep."""
        self.git("config", "core.trustctime", "false")
        file, index = Path(self.top) / "a.rs", Path(self.top) / ".git/index"
        os.utime(file, (1_000_000, 1_000_000))
        self.git("update-index", "--refresh")
        before = rbuild.content_tree(self.top)
        self.write("a.rs", "fn z() {}\n")
        os.utime(file, (1_000_000, 1_000_000))
        os.utime(index, (1_000_000, 1_000_000))
        self.assertNotEqual(rbuild.content_tree(self.top), before)

    def test_outside_a_repository_there_is_none(self):
        with tempfile.TemporaryDirectory() as bare:
            self.assertIsNone(rbuild.content_tree(bare))


if __name__ == "__main__":
    unittest.main()
