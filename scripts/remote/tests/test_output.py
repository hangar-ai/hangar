"""What the tool prints reaches a pipe that is full and non-blocking, as ssh leaves the one it shares with the tool."""

import os
import subprocess
import sys
import threading
import time
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
LINES = 20_000
PRINTS = f"""
import importlib.util, os, sys
spec = importlib.util.spec_from_file_location("rbuild", {str(HERE / "hangar_rbuild.py")!r})
rbuild = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rbuild)
os.set_blocking(2, False)
if sys.argv[1] == "steady":
    rbuild.steady_output()
for n in range({LINES}):
    sys.stdout.buffer.write(b"test a::test_with_a_long_enough_name_%d ... ok\\n" % n)
    sys.stdout.buffer.flush()
rbuild.say("the last word")
"""


def run(how):
    """The program above, its stdout and stderr one pipe that nobody reads for a moment -> (exit code, what was read)."""
    read, write = os.pipe()
    program = subprocess.Popen([sys.executable, "-B", "-c", PRINTS, how], stdout=write, stderr=write)
    os.close(write)
    got = []

    def drain():
        time.sleep(0.5)
        with os.fdopen(read, "rb") as pipe:
            got.append(pipe.read())

    reader = threading.Thread(target=drain)
    reader.start()
    code = program.wait(60)
    reader.join(60)
    return code, got[0]


class Output(unittest.TestCase):
    def test_a_full_pipe_is_waited_for_and_nothing_is_lost(self):
        code, text = run("steady")
        self.assertEqual(code, 0, text[-400:])
        lines = text.splitlines()
        self.assertEqual(len(lines), LINES + 1)
        self.assertEqual(lines[LINES - 1], b"test a::test_with_a_long_enough_name_%d ... ok" % (LINES - 1))
        self.assertIn(b"the last word", lines[-1])

    def test_it_is_what_plain_output_dies_of(self):
        code, text = run("plain")
        self.assertNotEqual(code, 0)
        self.assertLess(text.count(b"... ok"), LINES)


if __name__ == "__main__":
    unittest.main()
