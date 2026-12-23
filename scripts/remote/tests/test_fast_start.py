"""A run starts at once on a machine another call has just found up, and looks at everything when anything is off."""

import contextlib
import importlib.util
import io
import json
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from pathlib import Path
from unittest import mock

HERE = Path(__file__).resolve().parents[1]

sys.dont_write_bytecode = True  # a __pycache__ in vm/ would be shipped to the box

spec = importlib.util.spec_from_file_location("hangar_rbuild_fast_start", HERE / "hangar_rbuild.py")
rbuild = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rbuild)

INSTANCE = {"id": 7, "label": "hangar-rbuild 1797900000 idle", "actual_status": "running", "ssh_host": "h", "ssh_port": 22,
            "dph_total": 0.2, "start_date": 1797900000}


class FastStart(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.asked, self.labels = [], []  # what went over SSH, what was written on the instance
        self.answer = {"retired": False, "watchdog": True}
        self.scripts, self.alive = None, True

        def ssh(_m, command, timeout=None, data=None):
            self.asked.append(command)
            tools = f"={rbuild.provision_hash()}\n={self.scripts or rbuild.vm_hash()}\n"
            out = (tools if command.startswith("echo =") else "") + (f"@@HB-HELLO {json.dumps(self.answer)}\n" if "hello" in command else "")
            return subprocess.CompletedProcess([], 0 if self.alive else 255, out, "")

        def vast(*args, parse=True, timeout=120):
            if args[0] == "label":
                self.labels.append(args[3].split()[2])
                return ""
            self.asked.append("vast " + args[0])
            return [dict(INSTANCE)]

        patch = mock.patch.multiple(rbuild, STATE=folder.name, EVENTS=f"{folder.name}/events.jsonl", LABEL="hangar-rbuild", ssh=ssh, vast=vast,
                                    guard=lambda dph: None)
        patch.start()
        self.addCleanup(patch.stop)

    def start(self, state="busy"):
        """One call -> (the machine's id, whether it looked at Vast)."""
        self.asked.clear()
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            m = rbuild.ensure_instance(state)
        for t in threading.enumerate():
            if t is not threading.current_thread():
                t.join(5)
        return m["id"], "vast show" in self.asked

    def test_the_second_call_asks_the_machine_only(self):
        self.assertEqual(self.start(), (7, True))
        self.assertEqual(self.start(), (7, False))
        self.assertEqual(len(self.asked), 1)
        self.assertEqual(self.labels, ["busy"])  # written once: it says busy since a moment

    def test_a_machine_that_was_let_go_is_marked_in_use_again(self):
        self.start()
        rbuild.set_label(7, "idle")
        self.assertEqual(self.start(), (7, False))
        self.assertEqual(self.labels, ["busy", "idle", "busy"])

    def test_the_box_scripts_go_only_when_they_changed(self):
        sent = []
        with mock.patch.object(rbuild, "rsync", lambda m, args, what: sent.append(what)):
            self.start()
            self.assertEqual(sent, [])
            Path(rbuild.STATE, "seen.json").unlink()
            self.scripts = "0" * 16
            self.start()
        self.assertEqual(sent, ["box scripts"])

    def test_no_wait_for_the_call_that_holds_the_lock(self):
        self.start()
        with rbuild.Flock("instance.lock", "a test"):
            t0 = time.time()
            self.assertEqual(self.start(), (7, False))
            self.assertLess(time.time() - t0, 5)

    def test_everything_is_looked_at_when_something_is_off(self):
        for what, change in (("older box scripts", {"scripts": "0" * 16}), ("retired", {"answer": {"retired": True, "watchdog": True}}),
                             ("no watchdog", {"answer": {"retired": False, "watchdog": False}}), ("no answer", {"alive": False})):
            with self.subTest(what):
                self.start()
                with mock.patch.multiple(self, **change):
                    self.assertIsNone(rbuild.seen_machine("busy"))

    def test_an_old_or_broken_note_is_not_used(self):
        self.start()
        note = Path(rbuild.STATE, "seen.json")
        seen = json.loads(note.read_text())
        for text in (json.dumps({**seen, "t": time.time() - rbuild.SEEN_S - 1}), json.dumps({**seen, "t": time.time() + 3600}), "{", "[]",
                     json.dumps({"t": time.time(), "machine": {}})):
            note.write_text(text)
            self.assertIsNone(rbuild.seen_machine("busy"), text)
        self.assertEqual(self.start(), (7, True))

    def test_a_destroyed_machine_is_forgotten(self):
        self.start()
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            rbuild.destroy(7, "a test")
        self.assertEqual(rbuild.seen_read(), {})


if __name__ == "__main__":
    unittest.main()
