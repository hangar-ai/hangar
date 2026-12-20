"""Run scripts/ci-check twice against a simulated GitHub with delayed run visibility."""

import subprocess
import tempfile
import unittest
from pathlib import Path

CHECK = Path(__file__).resolve().parents[2] / "ci-check"

GIT = r"""
case "$*" in
  'rev-parse --show-toplevel') pwd ;;
  'rev-parse HEAD') echo "$SHA" ;;
  status*) ;;
  push*) echo "$*" >> pushes ;;
  *) exit 2 ;;
esac
"""

GH = r"""
case "$1 $2" in
  'workflow run')
    [[ $3 == ci.yml && $4 == --ref ]]
    echo "$5" >> refs ;;
  'run list')
    [[ $* == *"--workflow ci.yml --branch $(tail -1 refs) --event workflow_dispatch"* ]]
    [[ $* == *"$SHA"* ]]
    if [[ $ATTEMPT == 1 ]]; then
      echo 101
    elif [[ ! -f polled ]]; then
      # Only the previous run is visible. It matches if the branch was reused.
      touch polled
      if [[ $(head -1 refs) == "$(tail -1 refs)" ]]; then echo 101; fi
    else
      echo 102
    fi ;;
  'run view')
    echo "$3" >> viewed
    case "$*" in
      *'--json url'*) echo "https://example.invalid/$3" ;;
      *'--json status,conclusion'*)
        if [[ $3 == 101 ]]; then echo 'completed failure'
        elif [[ ! -f started ]]; then touch started; echo 'in_progress '
        else echo 'completed success'; fi ;;
    esac ;;
  *) exit 2 ;;
esac
"""


class CiCheck(unittest.TestCase):
    def test_retry_waits_for_its_own_run_and_cleans_up_its_own_branch(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name, body in {"git": GIT, "gh": GH, "sleep": "exit 0"}.items():
                command = root / name
                command.write_text("#!/bin/bash\nset -eu\n" + body)
                command.chmod(0o755)
            sha = "a" * 40
            for attempt, expected in [(1, 1), (2, 0)]:
                (root / "viewed").write_text("")
                result = subprocess.run(
                    ["bash", CHECK],
                    cwd=root,
                    env={"PATH": f"{tmp}:/usr/bin:/bin", "SHA": sha, "ATTEMPT": str(attempt)},
                    capture_output=True,
                    check=False,
                    text=True,
                    timeout=10,
                )
                self.assertEqual(result.returncode, expected, result.stdout + result.stderr)
                self.assertEqual(set((root / "viewed").read_text().splitlines()), {str(100 + attempt)})
            self.assertTrue((root / "polled").exists())
            self.assertTrue((root / "started").exists())
            first, second = (root / "refs").read_text().splitlines()
            self.assertNotEqual(first, second)
            pushes = (root / "pushes").read_text().splitlines()
            for index, ref in enumerate([first, second]):
                self.assertTrue(pushes[2 * index].endswith(f"{sha}:refs/heads/{ref}"))
                self.assertTrue(pushes[2 * index + 1].endswith(f"--delete {ref}"))
