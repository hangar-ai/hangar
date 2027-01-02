"""What a lane holds for nothing goes, and nothing else: a lane made here with units as cargo 1.100 lays them out."""
import base64
import contextlib
import fcntl
import io
import json
import os
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

import test_stop

HERE = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True
with mock.patch.object(sys, "path", [str(HERE / "vm"), *sys.path]):
    import trim

HOUR = 3600


@unittest.skipUnless(sys.platform == "linux", "the box is a Linux machine")
class Trim(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.now = time.time()
        self.lane = Path(folder.name).resolve() / "hb/lanes/0"
        self.registry = self.lane.parents[2] / "registry"
        self.target = self.lane / "target"
        self.target.mkdir(parents=True)
        (self.target / ".rustc_info.json").write_text("{}")
        self.prints = 0
        self.ours = self.source("crates/ours/lib.rs", 500)

    def source(self, path, hours, folder=None):
        file = (folder or self.lane / "src") / path
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text("fn main() {}")
        self.date(file, hours)
        return file

    def date(self, path, hours):
        os.utime(path, (self.now - hours * HOUR,) * 2)

    def unit(self, name, hours, source, deps=(), profile="debug", finished=True):
        """A unit built `hours` ago from `source`, on the units `deps`."""
        path = self.target / profile / "build" / name
        marks, out = path / "fingerprint", path / "out"
        marks.mkdir(parents=True)
        out.mkdir()
        self.prints += 1
        (marks / "invoked.timestamp").touch()
        (marks / "lib-x.json").write_text(json.dumps({"deps": [[1, "dep", False, self.print_of(d)] for d in deps]}))
        if finished:
            (marks / "lib-x").write_text(self.prints.to_bytes(8, "little").hex())
        shown = source.relative_to(self.lane / "src") if (self.lane / "src") in source.parents else source
        (out / "x.d").write_text(f"{out}/libx.rlib: {shown}\n\n{shown}:\n")
        (out / "libx.rlib").write_bytes(b"x" * 100_000)
        for file in (marks / "invoked.timestamp", marks / "lib-x.json", out / "x.d", out / "libx.rlib", marks, out, path):
            self.date(file, hours)
        return path

    @staticmethod
    def print_of(path):
        return int.from_bytes(bytes.fromhex((path / "fingerprint/lib-x").read_text()), "little")

    def gone(self, used=None):
        gone, _, _ = trim.look(str(self.lane), used or {}, self.now)
        return {os.path.relpath(u.path, self.target): u.why for u in gone}

    def test_a_changed_source_takes_what_stands_on_it_and_leaves_the_rest(self):
        changed = self.source("crates/base/lib.rs", 1)
        old = self.unit("base/1", 2, changed)
        self.unit("ours/1", 2, self.ours, [old])
        new = self.unit("base/2", 0.5, changed)
        self.unit("ours/2", 0.5, self.ours, [new])
        self.assertEqual(self.gone(), {"debug/build/base/1": "a source changed", "debug/build/ours/1": "what it stands on is built again"})

    def test_a_source_that_is_gone_and_a_build_that_was_cut(self):
        removed = self.source("crates/removed/lib.rs", 5)
        self.unit("removed/1", 2, removed)
        removed.unlink()
        self.unit("ours/1", 2, self.ours, finished=False)
        self.assertEqual(self.gone(), {"debug/build/removed/1": "a source is gone", "debug/build/ours/1": "never finished"})

    def test_what_was_begun_within_the_hour_is_left_alone(self):
        self.unit("ours/1", 0.5, self.ours, finished=False)
        self.unit("ours/2", 1.5, self.ours, finished=False)
        self.assertEqual(self.gone(), {"debug/build/ours/2": "never finished"})

    def test_a_run_that_waits_for_a_lane_puts_it_off_to_an_hour(self):
        used, queue = Path(f"{self.lane}.used"), self.lane.parent / "queue"
        used.write_text("{}")
        queue.mkdir()
        with mock.patch.object(trim.subprocess, "Popen") as popen, open(f"{self.lane}.lock", "a") as lock:
            def begins(hours):
                self.date(used, hours)
                popen.reset_mock()
                answer = trim.begin(str(self.lane), lock, os.devnull)
                self.assertEqual(popen.called, answer)
                return answer
            self.assertEqual([begins(h) for h in (0.4, 0.6)], [False, True])
            (queue / "1-0-1-4").touch()
            self.assertEqual([begins(h) for h in (0.6, 1.1)], [False, True])

    def test_a_crate_of_others_stays_while_one_of_ours_uses_it_and_a_day_more(self):
        serde = self.source("serde/lib.rs", 900, self.registry)
        used, left, unknown = (self.unit(f"{n}/1", 200, serde) for n in ("serde", "left", "unknown"))
        self.unit("ours/1", 100, self.ours, [used])
        for hours, expected in ((23, {}), (25, {"debug/build/left/1": "not used for a day"})):
            ledger = {str(used): self.now - 90 * HOUR, str(left): self.now - hours * HOUR}
            self.assertEqual(self.gone(ledger), expected)
        self.assertTrue(unknown.exists())

    def test_a_crate_only_a_stale_program_used_counts_from_its_build(self):
        serde = self.source("serde/lib.rs", 900, self.registry)
        dep = self.unit("serde/1", 200, serde)
        self.unit("ours/1", 3, self.source("crates/ours/new.rs", 1), [dep])
        self.assertEqual(list(self.gone({str(dep): self.now - 90 * HOUR})), ["debug/build/ours/1"])

    def test_what_is_made_to_be_downloaded_waits_for_a_day(self):
        changed = self.source("crates/app/main.rs", 1)
        self.unit("app/1", 3, changed, profile="dist")
        self.unit("app/1", 30, changed, profile="setup")
        self.assertEqual(self.gone(), {"setup/build/app/1": "a source changed"})

    def test_another_system_kept_in_the_lane_is_looked_at_by_itself(self):
        """Its units stand on each other; the same crates of the lane's own target are not theirs."""
        (self.target / "windows").mkdir()
        (self.target / "windows/.rustc_info.json").write_text("{}")
        dep = self.unit("serde/1", 3, self.source("serde/lib.rs", 900, self.registry), profile="windows/debug")
        self.unit("ours/1", 3, self.ours, [dep], profile="windows/x86_64-pc-windows-msvc/debug")
        self.assertEqual(self.gone(), {})

    def test_what_is_not_understood_stays(self):
        (self.target / "kit-wasm/x").mkdir(parents=True)
        (self.target / "debug/other").mkdir(parents=True)
        self.unit("ours/1", 2, self.ours)
        (self.target / "debug/build/ours/1/out/x.d").unlink()
        self.assertEqual(self.gone(), {})

    def run_trim(self, *args):
        return subprocess.run([sys.executable, "-B", str(HERE / "vm/trim.py"), *args], capture_output=True, text=True, timeout=30,
                              env={**os.environ, "HB_ROOT": str(self.lane.parents[1])}).stdout

    def stale_and_good(self):
        changed = self.source("crates/base/lib.rs", 1)
        stale, good = self.unit("base/1", 2, changed), self.unit("ours/1", 2, self.ours)
        for unit, name in ((stale, "base"), (good, "ours")):
            os.link(unit / "out/libx.rlib", self.target / "debug" / name)
        return stale, good

    def test_the_list_deletes_nothing(self):
        stale, _ = self.stale_and_good()
        self.assertIn("1 units of 2", self.run_trim("--show"))
        self.assertTrue(stale.exists() and (self.target / "debug/base").exists())
        self.assertFalse(Path(f"{self.lane}.used").exists())

    def test_a_trimming_takes_the_program_linked_from_the_unit_too(self):
        stale, good = self.stale_and_good()
        self.run_trim()
        self.assertFalse(stale.exists() or (self.target / "debug/base").exists())
        self.assertTrue(good.exists() and (self.target / "debug/ours").exists())
        self.assertEqual(list(self.target.glob(".old-*")), [])

    def test_a_lane_in_use_is_left_alone(self):
        stale, _ = self.stale_and_good()
        with open(f"{self.lane}.lock", "a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            self.assertIn("in use", self.run_trim())
        self.assertTrue(stale.exists())

    def test_after_a_run_it_takes_over_the_lock_and_gives_it_back(self):
        stale, good = self.stale_and_good()
        log = self.lane.parent / "log"
        with open(f"{self.lane}.lock", "a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            self.assertTrue(trim.begin(str(self.lane), lock, str(log)))
        # The run is over, its lock closed: a next run gets the lane only once the units are aside.
        with open(f"{self.lane}.lock", "a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            self.assertFalse(stale.exists(), log.read_text())
            self.assertTrue(good.exists())
            self.assertFalse(trim.begin(str(self.lane), lock, str(log)), "it was a moment ago")
        until = time.time() + 15
        while "GB back" not in log.read_text() and time.time() < until:
            time.sleep(0.02)
        self.assertIn("1 units gone, 1 kept", log.read_text())

    def test_a_run_of_the_box_has_its_lane_trimmed_as_it_ends(self):
        stale, good = self.stale_and_good()
        hb = self.lane.parents[1]
        Path(f"{self.lane}.files").write_text("\0".join(str(p.relative_to(self.lane / "src")) for p in (self.lane / "src").rglob("*.rs")))
        (self.lane / "rustc.txt").write_text("rustc of the tests")
        box = hb.parent / "box.py"
        box.write_text(test_stop.BOX)
        payload = {"lanes": 1, "key": "tests", "kind": "cargo", "steps": [{"name": "step", "argv": ["true"]}]}
        run = subprocess.run([sys.executable, str(box), base64.b64encode(json.dumps(payload).encode()).decode()], input="go\n",
                             capture_output=True, text=True, timeout=30, env={**os.environ, "BOX_VM": str(HERE / "vm"), "BOX_HB": str(hb)})
        self.assertEqual(run.returncode, 0, run.stdout + run.stderr)
        with open(f"{self.lane}.lock", "a") as lock:  # the trimming has it until the units are aside
            fcntl.flock(lock, fcntl.LOCK_EX)
            self.assertEqual((stale.exists(), good.exists()), (False, True), run.stdout + run.stderr)

    def test_a_ledger_that_cannot_be_read_deletes_no_crate_of_others(self):
        self.unit("serde/1", 200, self.source("serde/lib.rs", 900, self.registry))
        Path(f"{self.lane}.used").write_text("{cut")
        self.run_trim()
        self.assertTrue((self.target / "debug/build/serde/1").exists())
        with contextlib.redirect_stdout(io.StringIO()):
            trim.show(str(self.lane))


if __name__ == "__main__":
    unittest.main()
