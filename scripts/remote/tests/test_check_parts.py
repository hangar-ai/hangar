"""A check in two parts on two machines: what each runs, what is said, and what one part's failure does to the other."""

import contextlib
import importlib.util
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

HERE = Path(__file__).resolve().parents[1]

sys.dont_write_bytecode = True  # a __pycache__ in vm/ would be shipped to the box


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


rbuild = load("hangar_rbuild_under_test", HERE / "hangar_rbuild.py")
STOPPED = "import time; print('started', flush=True); time.sleep(30)"


def machine(label, state, status="running"):
    return {"label": f"{label} 1797900000 {state}", "actual_status": status}


class Parts(unittest.TestCase):
    def check(self, parts, keep_going=False, second=2):
        """Runs check_in_parts with each part played by a Python program -> (exit code, output, [(part, machine)], recorded)."""
        started, recorded = [], []

        def start(name, k, _plan, _keep_going, output):
            started.append((name, k))
            program = parts[name]
            if isinstance(program, list):
                program = program[sum(1 for n, _ in started if n == name) - 1]
            return subprocess.Popen([sys.executable, "-c", program], stdout=output or subprocess.DEVNULL, stderr=subprocess.STDOUT)

        with tempfile.TemporaryFile("w+b") as raw:
            out = io.TextIOWrapper(raw, encoding="utf-8", write_through=True)
            with mock.patch.multiple(rbuild, start_part=start, POOL=6, POOL_INDEX=1, toplevel=lambda: "/w", clean_head=lambda top: "abc",
                                     passed_record=lambda top, sha: recorded.append(sha)), \
                    contextlib.redirect_stdout(out), contextlib.redirect_stderr(io.StringIO()):
                code = rbuild.check_in_parts(second, keep_going, None)
            raw.seek(0)
            text = raw.read().decode()
            out.detach()
        return code, text, started, recorded

    def test_the_two_parts_are_the_whole_check(self):
        both = [s for part in rbuild.CHECK_PARTS.values() for s in part]
        self.assertCountEqual([s["name"] for s in both], [s["name"] for s in rbuild.CHECK_STEPS])

    def test_both_passed_vouches_for_the_commit(self):
        code, text, started, recorded = self.check({"lints and core": "", "tests": "print('test result: ok')"})
        self.assertEqual((code, recorded), (0, ["abc"]))
        self.assertEqual(started, [("lints and core", 1), ("tests", 2)])
        self.assertIn("test result: ok", text)

    def test_failed_tests_stop_the_lints_and_are_read_last(self):
        t0 = time.time()
        code, text, _, recorded = self.check({"lints and core": STOPPED, "tests": "import sys; print('one failed'); sys.exit(101)"})
        self.assertEqual((code, recorded), (101, []))
        self.assertTrue(text.rstrip().endswith("one failed"), text)
        self.assertLess(time.time() - t0, 20)

    def test_a_failed_lint_stops_the_tests_and_their_unfinished_output_is_not_shown(self):
        code, text, _, recorded = self.check({"lints and core": "import sys, time; time.sleep(1); sys.exit(3)", "tests": STOPPED})
        self.assertEqual((code, recorded, text), (3, [], ""))

    def test_keep_going_lets_both_finish(self):
        slow = "import time; time.sleep(1); print('tests done')"
        code, text, _, recorded = self.check({"lints and core": "import sys; sys.exit(3)", "tests": slow}, keep_going=True)
        self.assertEqual((code, recorded), (3, []))
        self.assertIn("tests done", text)

    def test_a_machine_that_cannot_be_had_gives_the_tests_back(self):
        gone = "import sys; print('no build machine: gone'); sys.exit(75)"
        code, text, started, recorded = self.check({"lints and core": "", "tests": [gone, "print('ran here')"]})
        self.assertEqual((code, recorded), (0, ["abc"]))
        self.assertEqual(started[1:], [("tests", 2), ("tests", 1)])
        self.assertEqual(text.strip(), "ran here")

    def test_its_own_machine_refused_gives_the_rest_to_the_one_that_is_up(self):
        """23 December 2026: machine 1 was up and over its budget guard; two checks ended with 75 while others were up."""
        refused = "import sys; sys.exit(75)"
        code, text, started, recorded = self.check({"lints and core": [refused, ""], "tests": "import time; time.sleep(1); print('passed')"})
        self.assertEqual((code, recorded, text.strip()), (0, ["abc"], "passed"))
        self.assertEqual(started, [("lints and core", 1), ("tests", 2), ("lints and core", 2)])

    def test_a_red_part_moved_there_is_red_not_75(self):
        refused = "import sys; sys.exit(75)"
        code, _, _, recorded = self.check({"lints and core": [refused, "import sys; sys.exit(101)"], "tests": STOPPED})
        self.assertEqual((code, recorded), (101, []))

    def test_both_machines_refused_is_75(self):
        refused = "import sys; sys.exit(75)"
        code, _, started, recorded = self.check({"lints and core": refused, "tests": refused})
        self.assertEqual((code, len(started), recorded), (75, 3, []))

    def test_no_machine_at_all_is_75_once(self):
        gone = "import sys; sys.exit(75)"
        code, _, started, _ = self.check({"lints and core": STOPPED, "tests": gone})
        self.assertEqual((code, len(started)), (75, 3))


class OtherMachine(unittest.TestCase):
    def pick(self, live, spent=()):
        with mock.patch.multiple(rbuild, POOL=6, POOL_INDEX=1, has_room=lambda k: k not in spent):
            return rbuild.other_machine(live)

    def test_an_idle_one_first_never_its_own(self):
        live = [machine("hangar-rbuild-1", "idle"), machine("hangar-rbuild-2", "busy"), machine("hangar-rbuild", "idle")]
        self.assertEqual(self.pick(live), 0)

    def test_a_busy_one_rather_than_none(self):
        self.assertEqual(self.pick([machine("hangar-rbuild-1", "busy"), machine("hangar-rbuild-4", "busy")]), 4)

    def test_none_is_rented_for_it(self):
        starting = [machine("hangar-rbuild-3", "boot"), machine("hangar-rbuild-2", "idle", "loading"), machine("hangar-rbuild-trial", "idle")]
        self.assertIsNone(self.pick([machine("hangar-rbuild-1", "busy"), *starting]))

    def test_never_one_whose_day_is_spent(self):
        live = [machine("hangar-rbuild-1", "idle"), machine("hangar-rbuild-2", "idle"), machine("hangar-rbuild-4", "busy")]
        self.assertEqual(self.pick(live, spent={2}), 4)
        self.assertIsNone(self.pick(live, spent={2, 4}))


class SpentDay(unittest.TestCase):
    """A machine of the pool that has spent its day gives its worktrees to the next one: seen on 2026-12-23, when the
    checks of every delivery of a project fell on the one machine that had, and none ran."""

    def move(self, spent, argv=("check", "--affected"), **env):
        """Runs move_to_room with each machine's spend of the day -> the machine it moved to, None when it stayed."""
        moved = []
        with tempfile.TemporaryDirectory() as home:
            for k, usd in spent.items():
                state = os.path.join(home, "hangar-rbuild" + (f"-{k}" if k else ""))
                os.makedirs(state)
                with open(os.path.join(state, "events.jsonl"), "w", encoding="utf-8") as f:
                    f.write(json.dumps({"event": "create", "id": 1, "dph": 0.35, "t": time.time()}) + "\n")
                    f.write(json.dumps({"event": "transfer", "id": 1, "t": time.time(), "traffic_usd": usd}) + "\n")
            clean = {k: v for k, v in os.environ.items() if not k.startswith("HANGAR_RBUILD_")}
            with mock.patch.dict(os.environ, {**clean, "XDG_STATE_HOME": home, **env}, clear=True), \
                    mock.patch.multiple(rbuild, POOL=3, POOL_INDEX=1, GUARD=5.0), contextlib.redirect_stderr(io.StringIO()), \
                    mock.patch.object(rbuild.os, "execve", lambda _python, run, env: moved.append((run[3:], env["HANGAR_RBUILD_POOL_INDEX"]))):
                rbuild.move_to_room(list(argv))
        for run, _ in moved:
            self.assertEqual(run, list(argv))
        return int(moved[0][1]) if moved else None

    def test_with_room_it_stays(self):
        self.assertIsNone(self.move({1: 4.6}))

    def test_spent_the_next_with_room_takes_the_run(self):
        self.assertEqual(self.move({1: 4.75}), 2)
        self.assertEqual(self.move({1: 4.75, 2: 5.2}), 0)

    def test_all_spent_it_stays_and_its_guard_says_so(self):
        self.assertIsNone(self.move({0: 4.8, 1: 4.75, 2: 5.2}))

    def test_a_machine_named_by_hand_is_kept(self):
        self.assertIsNone(self.move({1: 4.75}, HANGAR_RBUILD_STATE="/named"))

    def test_the_run_that_moved_is_that_machine_s(self):
        with mock.patch.dict(os.environ, {"HANGAR_RBUILD_POOL_INDEX": "2", "HANGAR_RBUILD_STATE": "", "HANGAR_RBUILD_LABEL": ""}), \
                mock.patch.object(rbuild, "POOL", 3):
            self.assertEqual(rbuild._pool_index(), 2)


class FullMachine(unittest.TestCase):
    """A run that finds every lane busy goes to a machine that is up: seen on 2026-12-23, when a worktree waited 40
    minutes for a lane while two machines of the pool were idle."""

    def go(self, here, up, tried="", room=lambda k: True, **env):
        """go_elsewhere(here) -> (the machine, what it says was tried, whether a machine_env() call), None when it stays."""
        went = []
        live = [{"label": f"hangar-rbuild{f'-{k}' if k else ''} 1 {state}", "actual_status": "running"} for k, state in up.items()]
        clean = {k: v for k, v in os.environ.items() if not k.startswith("HANGAR_RBUILD_")}
        with mock.patch.dict(os.environ, {**clean, **({"HANGAR_RBUILD_TRIED": tried} if tried else {}), **env}, clear=True), \
                mock.patch.multiple(rbuild, POOL=4, POOL_INDEX=1, has_room=room, family=lambda: live), \
                mock.patch.object(rbuild.os, "execve", lambda _python, run, env: went.append((run, env))), \
                contextlib.redirect_stderr(io.StringIO()):
            rbuild.go_elsewhere(here)
        if not went:
            return None
        run, new = went[0]
        self.assertEqual(run[3:], sys.argv[1:])
        k = new.get("HANGAR_RBUILD_PICKED") or new["HANGAR_RBUILD_POOL_INDEX"]
        return int(k), new["HANGAR_RBUILD_TRIED"], "HANGAR_RBUILD_STATE" in new

    def test_an_idle_machine_takes_it(self):
        self.assertEqual(self.go(1, {0: "idle", 1: "busy", 2: "busy", 3: "busy"}), (0, "1", False))

    def test_a_busy_one_may_have_a_lane_and_none_is_tried_twice(self):
        self.assertEqual(self.go(1, {1: "busy", 2: "busy", 3: "busy"}), (2, "1", False))
        self.assertEqual(self.go(2, {1: "busy", 2: "busy", 3: "busy"}, tried="1"), (3, "1,2", False))

    def test_all_full_it_goes_back_to_its_own_and_waits_there(self):
        self.assertEqual(self.go(3, {1: "busy", 2: "busy", 3: "busy"}, tried="1,2"), (1, "1,2,3", False))

    def test_alone_or_with_no_budget_elsewhere_it_stays(self):
        self.assertIsNone(self.go(1, {1: "busy"}))
        self.assertIsNone(self.go(1, {0: "idle", 1: "busy"}, room=lambda k: k == 1))

    def test_a_part_of_a_check_moves_too_with_its_machine_s_own_state(self):
        part = {"HANGAR_RBUILD_STATE": "/s/hangar-rbuild-2", "HANGAR_RBUILD_LABEL": "hangar-rbuild-2", "HANGAR_RBUILD_PICKED": "2"}
        self.assertEqual(self.go(2, {0: "idle", 1: "busy", 2: "busy"}, **part), (0, "2", True))

    def test_only_a_machine_the_pool_picked_is_left(self):
        def place(**env):
            clean = {k: v for k, v in os.environ.items() if not k.startswith("HANGAR_RBUILD_")}
            with mock.patch.dict(os.environ, {**clean, **env}, clear=True), mock.patch.multiple(rbuild, POOL=4, POOL_INDEX=1):
                return rbuild.pool_place()
        self.assertEqual(place(), 1)
        self.assertEqual(place(HANGAR_RBUILD_STATE="/s/hangar-rbuild-3", HANGAR_RBUILD_PICKED="3"), 3)
        self.assertIsNone(place(HANGAR_RBUILD_STATE="/named/by/hand"))


class WhereItRan(unittest.TestCase):
    """What fetches a program asks the machine that built it. On 2026-12-23 a build that had changed machine left its caller
    fetching from the first one, where a lane of the same number may hold another worktree's older program."""

    def patience(self, *argv, here=1, tried=(), tool=str(HERE / "hangar_rbuild.py"), **env):
        clean = {k: v for k, v in os.environ.items() if not k.startswith("HANGAR_RBUILD_")}
        with mock.patch.dict(os.environ, {**clean, **env}, clear=True), mock.patch.object(rbuild, "ELSEWHERE_S", 30), \
                mock.patch.object(sys, "argv", [tool]):
            return rbuild.patience_for([{"argv": ["cargo", *argv]}], here, tried)

    def test_a_run_whose_programs_are_fetched_stays_unless_it_is_followed(self):
        for argv in (["build", "-p", "hangar-app"], ["test", "--no-run"], ["xwin", "build"], ["--config", "x.toml", "build"]):
            self.assertIsNone(self.patience(*argv), argv)
            self.assertEqual(self.patience(*argv, HANGAR_RBUILD_WHERE="/tmp/where"), 30, argv)

    def test_a_run_that_only_answers_moves(self):
        for argv in (["test", "-p", "hangar-core"], ["clippy"], ["check"], ["test", "-p", "x", "--", "build"]):
            self.assertEqual(self.patience(*argv), 30, argv)
        self.assertEqual(self.patience("test", here=2, tried=[1]), 0)
        self.assertIsNone(self.patience("test", here=1, tried=[1, 2]))
        self.assertIsNone(self.patience("test", here=None))

    def test_another_tool_that_builds_through_this_one_stays(self):
        # the release of 3.4.14 moved, and started this script with the release's own arguments: "unknown command 'build'"
        self.assertIsNone(self.patience("test", tool=str(HERE.parent / "release" / "hangar_release.py")))

    def machine_of(self, command, note):
        """The machine of the pool that `rbuild <command>` picks with this note of the last run."""
        clean = {k: v for k, v in os.environ.items() if not k.startswith("HANGAR_RBUILD_")}
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "where")
            env = {**clean, "HANGAR_RBUILD_POOL": "6", "HANGAR_RBUILD_WHERE": path}
            with mock.patch.dict(os.environ, env, clear=True), mock.patch.object(sys, "argv", ["rbuild", command, "true"]):
                if note is not None:
                    rbuild.note_where(**note)
                return load("hangar_rbuild_picking", HERE / "hangar_rbuild.py").POOL_INDEX

    def test_ssh_goes_where_the_last_run_was(self):
        own = self.machine_of("ssh", None)
        other = (own + 2) % 6
        self.assertEqual(self.machine_of("ssh", {"machine": other, "lane": 1, "code": 0}), other)
        self.assertEqual(self.machine_of("cargo", {"machine": other, "lane": 1, "code": 0}), own)
        self.assertEqual(self.machine_of("ssh", {}), own)
        self.assertEqual(self.machine_of("ssh", {"machine": None, "lane": 1, "code": 0}), own)


class LanesOfTheBox(unittest.TestCase):
    """vm/remote.py's side: what waits for a lane says when it has waited enough, and holds the one it gets."""

    def setUp(self):
        with mock.patch.object(sys, "path", [str(HERE / "vm"), *sys.path]):
            self.box = load("remote_box_under_test", HERE / "vm" / "remote.py")
        self.home = tempfile.TemporaryDirectory()
        self.addCleanup(self.home.cleanup)
        for name, value in {"LANES": self.home.name, "contact": lambda: None, "say": lambda *_: None}.items():
            patch = mock.patch.object(self.box, name, value)
            patch.start()
            self.addCleanup(patch.stop)

    def lane(self, i, used=0.0):
        os.makedirs(os.path.join(self.home.name, str(i), "target"))
        with open(os.path.join(self.home.name, f"{i}.json"), "w", encoding="utf-8") as f:
            json.dump({"used": used}, f)

    def guard(self, free, held=(), sizes=None):
        """ensure_space() for lane 0 on a 160 GB disk with `free` GB free -> its report and the lanes pruned whole."""
        gb, left, whole = self.box.GB, [free], []
        sizes = dict(sizes or {})

        def prune(i, all_of_it):
            freed = sizes.pop(i, 0) if all_of_it else 0
            left[0] += freed
            whole.extend([i] if freed else [])
            return freed * gb
        locks = [self.box.try_lock(i) for i in held]
        try:
            with mock.patch.multiple(self.box, STATE=self.home.name, SEED_OUT=self.home.name + "/none", prune_lane=prune,
                                     measure_later=lambda *lanes: None,
                                     disk=lambda: (left[0] * gb, 160 * gb),
                                     size=lambda path, exclude=(), within=None: sizes.get(int(path.split("/")[-2]), 0) * gb):
                return self.box.ensure_space(0, 20, 15), whole
        finally:
            for lock in locks:
                lock.close()

    def test_room_is_made_for_what_the_others_still_write(self):
        for i in range(4):
            self.lane(i, used=i)
        # 33 GB free is enough alone; not beside two runs that began from the seed a moment ago, seen on 2026-12-23
        self.assertEqual(self.guard(33, held=(), sizes={1: 20, 2: 20, 3: 20})[1], [])
        rep, whole = self.guard(33, held=(1, 2), sizes={0: 20, 1: 4, 2: 4, 3: 20})
        self.assertEqual((rep["ok"], whole), (True, [3]))
        # nothing idle left to prune: the run goes on, its own lane kept
        rep, whole = self.guard(33, held=(1, 2, 3), sizes={0: 20, 1: 4, 2: 4, 3: 4})
        self.assertEqual((rep["ok"], whole), (True, []))
        # short even for itself: its own lane goes, and it is refused when that is not enough
        self.assertEqual(self.guard(10, held=(1, 2, 3), sizes={0: 20})[1], [0])
        self.assertFalse(self.guard(1, held=(1, 2, 3), sizes={0: 5})[0]["ok"])

    def test_a_run_reads_no_lane_whose_size_is_known(self):
        self.lane(1)
        with open(os.path.join(self.home.name, "1", "target", "lib"), "w", encoding="utf-8") as f:
            f.write("l" * 300_000)
        self.assertEqual(self.box.measure(1), 0)
        with mock.patch.object(self.box, "size", side_effect=AssertionError("the lane is read")):
            self.assertGreaterEqual(self.box.lane_size(1), 300_000)
            self.assertEqual(self.box.lane_size(2), 0, "a lane with no target holds nothing")
            with mock.patch.object(self.box, "disk", side_effect=[(5_000, 10_000), (5_000, 10_000)]):
                self.assertGreaterEqual(self.box.prune_lane(1, whole=True), 300_000)
        self.assertEqual(self.box.lane_size(1), 0)
        self.assertFalse(os.path.exists(os.path.join(self.home.name, "1.size")))

    def test_what_a_light_pruning_frees_is_taken_off_the_known_size(self):
        self.lane(1)
        os.makedirs(os.path.join(self.home.name, "1", "target", "debug", "incremental"))
        self.box.keep_size(os.path.join(self.home.name, "1.size"), 9_000)
        with mock.patch.object(self.box, "disk", side_effect=[(5_000, 10_000), (7_000, 10_000)]):
            self.assertEqual(self.box.prune_lane(1, whole=False), 2_000)
        self.assertEqual(self.box.lane_size(1), 7_000)

    def test_a_size_is_measured_by_a_program_of_its_own_and_not_after_every_run(self):
        self.lane(1)
        with mock.patch.object(self.box.subprocess, "Popen") as started:
            self.box.measure_later(1)
            self.assertEqual(started.call_args[0][0][-2:], ["measure", "1"])
            self.box.keep_size(os.path.join(self.home.name, "1.size"), 9_000)
            self.box.measure_later(1)
        self.assertEqual(started.call_count, 1)

    def test_lanes_nobody_measured_are_waited_for_once_in_all_then_measured_in_the_background(self):
        for i in range(5):
            self.lane(i)
        self.box.keep_size(os.path.join(self.home.name, "4.size"), self.box.BUILT_LANE)
        now, asked = [100.0], []

        def slow(_path, exclude=(), within=None):
            asked.append(within)
            now[0] += within  # none is read in time
            return 0

        locks = [self.box.try_lock(i) for i in (1, 2, 3, 4)]
        try:
            with mock.patch.object(self.box, "size", slow), mock.patch.object(self.box.time, "monotonic", lambda: now[0]), \
                    mock.patch.object(self.box.subprocess, "Popen") as started:
                self.assertEqual(self.box.growing(0), 3 * self.box.BUILT_LANE, "room for all they may write")
        finally:
            for lock in locks:
                lock.close()
        self.assertEqual(asked, [self.box.SIZE_WITHIN_S])
        self.assertEqual(started.call_count, 1)
        self.assertEqual(started.call_args[0][0][-4:], ["measure", "1", "2", "3"])

    def test_a_disk_full_for_a_moment_is_seen(self):
        gb = self.box.GB
        now = [30 * gb]
        with mock.patch.object(self.box, "disk", lambda: (now[0], 160 * gb)), self.box.LeastFree(every=0.005) as least:
            now[0] = gb // 2
            limit = time.time() + 5
            while least.free > gb and time.time() < limit:
                time.sleep(0.005)
            now[0] = 17 * gb
        self.assertEqual(least.free, gb // 2)
        self.assertLess(least.free, self.box.DISK_FULL)

    def test_no_lane_in_time_is_none_and_one_free_is_taken_at_once(self):
        first = self.box.acquire(2, "a", 0)
        second = self.box.acquire(2, "b", 0)
        self.assertEqual({first[0], second[0]}, {0, 1})
        with mock.patch.object(self.box.time, "sleep", lambda _: None):
            self.assertIsNone(self.box.acquire(2, "c", 0))
        second[1].close()
        self.assertEqual(self.box.acquire(2, "c", 0)[0], second[0])
        first[1].close()


class SeedCopy(unittest.TestCase):
    """An empty lane takes the seed whole, or not at all when the disk is too slow for it to be worth its time."""

    def setUp(self):
        with mock.patch.object(sys, "path", [str(HERE / "vm"), *sys.path]):
            self.box = load("remote_box_copying", HERE / "vm" / "remote.py")
        self.home = tempfile.TemporaryDirectory()
        self.addCleanup(self.home.cleanup)
        self.seed, self.target = os.path.join(self.home.name, "seed"), os.path.join(self.home.name, "0-target")
        os.makedirs(self.seed)
        with open(os.path.join(self.seed, "print"), "w", encoding="utf-8") as f:
            f.write("seed")

    def copy(self, program=None, total=1000, **box):
        """copy_seed(), `program` (sh) standing for cp when given."""
        path = os.environ["PATH"]
        if program:
            fake = os.path.join(self.home.name, "bin")
            os.makedirs(fake)
            with open(os.path.join(fake, "cp"), "w", encoding="utf-8") as f:
                f.write(f"#!/bin/sh\n{program}\n")
            os.chmod(os.path.join(fake, "cp"), 0o755)
            path = f"{fake}:{path}"
        with mock.patch.dict(os.environ, {"PATH": path}), mock.patch.multiple(self.box, **{"COPY_SEEN_S": 0.1, **box}):
            return self.box.copy_seed(self.seed, self.target, total, every=0.02)

    def nothing_left(self):
        self.assertFalse(os.path.exists(self.target))
        self.assertFalse(os.path.exists(self.target + ".coming"))

    def test_a_copy_is_whole_and_a_build_in_it_leaves_the_seed_alone(self):
        self.assertIsNone(self.copy())
        with open(os.path.join(self.target, "print"), "r+", encoding="utf-8") as f:  # as cargo does: into the file
            f.write("lane")
        with open(os.path.join(self.seed, "print"), encoding="utf-8") as f:
            self.assertEqual(f.read(), "seed")
        self.assertFalse(os.path.exists(self.target + ".coming"))

    # the last argument is where it copies to
    PART = 'for to; do :; done; mkdir "$to"; echo half > "$to/print"; exec sleep 30'

    def test_a_disk_too_slow_is_given_up_at_once(self):
        t0 = time.time()
        with mock.patch.object(self.box, "written", lambda _pid: int((time.time() - t0) * 100)):  # 100 B/s
            why = self.copy(self.PART, total=100_000)  # 1000 s, for 200 saved
        self.assertIn("longer than building them", why)
        self.assertLess(time.time() - t0, 10)
        self.nothing_left()

    def test_a_disk_that_slows_down_after_a_fast_start_is_given_up_too(self):
        t0 = time.time()
        with mock.patch.object(self.box, "written", lambda _pid: min(50_000, int((time.time() - t0) * 500_000))):
            why = self.copy(self.PART, total=100_000)
        self.assertIn("longer than building them", why)
        self.assertLess(time.time() - t0, 10)
        self.nothing_left()

    def test_a_copy_fast_enough_is_waited_for(self):
        t0 = time.time()
        with mock.patch.object(self.box, "written", lambda _pid: int((time.time() - t0) * 1000)):  # 100 s, for 200 saved
            self.assertIsNone(self.copy('for to; do :; done; sleep 0.5; mkdir "$to"', total=100_000))
        self.assertTrue(os.path.isdir(self.target))

    def test_the_size_of_a_seed_is_read_once(self):
        os.makedirs(os.path.join(self.seed, "target"))
        with mock.patch.object(self.box, "size", return_value=0):
            self.assertEqual(self.box.seed_bytes(self.seed), self.box.SEED_BYTES, "too slow to be read")
        with mock.patch.object(self.box, "size", return_value=7_000) as read:
            self.assertEqual([self.box.seed_bytes(self.seed), self.box.seed_bytes(self.seed)], [7_000, 7_000])
        self.assertEqual(read.call_count, 1)

    def test_a_copy_that_fails_says_why_and_leaves_nothing(self):
        self.assertIn("No space left", self.copy('for to; do :; done; mkdir "$to"; echo "No space left on device" >&2; exit 1'))
        self.nothing_left()


class Keys(unittest.TestCase):
    """Each machine of the pool is reached with the key it was rented with, whichever worktree asks."""

    def key(self, label, keys=(0, 1, 4)):
        with tempfile.TemporaryDirectory() as home:
            for k in keys:
                folder = Path(home, "hangar-rbuild" + (f"-{k}" if k else ""), "ssh")
                folder.mkdir(parents=True)
                (folder / "id_ed25519").touch()
            with mock.patch.dict(rbuild.os.environ, {"XDG_STATE_HOME": home}), \
                    mock.patch.multiple(rbuild, STATE=f"{home}/hangar-rbuild-1", LABEL="hangar-rbuild-1"):
                opts = rbuild.ssh_opts({"id": 7, "port": 22, "label": label})
            hosts = next(o for o in opts if o.startswith("UserKnownHostsFile="))
            state = Path(opts[opts.index("-i") + 1]).parents[1]
            self.assertEqual(hosts, f"UserKnownHostsFile={state}/ssh/known_hosts-7")
            return state.name

    def test_its_own_and_another_of_the_pool(self):
        self.assertEqual(self.key("hangar-rbuild-1 1797900000 idle"), "hangar-rbuild-1")
        self.assertEqual(self.key("hangar-rbuild-4 1797900000 busy"), "hangar-rbuild-4")
        self.assertEqual(self.key("hangar-rbuild 1797900000 busy"), "hangar-rbuild")

    def test_a_key_that_is_not_here_or_not_known(self):
        self.assertEqual(self.key("hangar-rbuild-3 1797900000 idle"), "hangar-rbuild-1")
        self.assertEqual(self.key("hangar-rbuild-trial 1797900000 idle"), "hangar-rbuild-1")


class Refused(unittest.TestCase):
    def test_a_refusal_is_kept_with_its_reason(self):
        """A machine that is up, over its guard: 75, and the journal says why."""
        with tempfile.TemporaryDirectory() as state, \
                mock.patch.multiple(rbuild, STATE=state, EVENTS=f"{state}/events.jsonl", GUARD=5.0,
                                    POOL=1,  # else, its real machine out of budget, it would start this run on the next one
                                    remote_run=lambda *a, **k: rbuild.guard(0.354)), \
                contextlib.redirect_stderr(io.StringIO()) as said:
            rbuild.jlog("create", id=1, dph=0.354)
            rbuild.jlog("transfer", id=1, traffic_usd=4.704)
            self.assertEqual(rbuild.main(["cargo", "test"]), 75)
            last = rbuild.jread()[-1]
        self.assertEqual((last["event"], last["cmd"]), ("refused", "cargo test"))
        self.assertIn("budget guard: 4.70 $ spent today", last["reason"])
        self.assertIn("no build machine: budget guard", said.getvalue())


if __name__ == "__main__":
    unittest.main()
