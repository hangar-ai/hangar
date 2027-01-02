"""Tests of scripts/remote/other-systems with a cargo and a rustc of their own: what it asks for, and when it says red.

    python3 -B -m unittest discover -s scripts/remote/tests
"""
import os
import subprocess
import sys
import tempfile
import unittest

PROGRAM = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "other-systems")
CARGO = """#!/bin/sh
echo "$@" >> "$ASKED"
[ "$2" = --version ] && exit 0
case "$*" in *windows*) said="$ON_WINDOWS";; *) said="$ON_MAC";; esac
if [ "$said" = shaders ]; then
  out="$CARGO_TARGET_DIR/other-systems/mac/aarch64-apple-darwin/debug/build/gpui-pre-apple/1/out"
  mkdir -p "$out"
  [ -e "$out/shaders.metallib" ] && exit 0
  said="error: couldn't read \\`$out/shaders.metallib\\`: No such file or directory"
fi
[ -z "$said" ] || { echo "$said" >&2; exit 101; }
"""
RUSTC = '#!/bin/sh\necho "$LIBS/$4"\n'


class OtherSystems(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.at = lambda *path: os.path.join(self.tmp.name, *path)
        for path, text in [("bin/cargo", CARGO), ("bin/rustc", RUSTC), ("llvm/clang-cl", ""), ("mac/zig/zig", ""),
                           ("libs/x86_64-pc-windows-msvc/libstd-1.rlib", ""), ("libs/aarch64-apple-darwin/libstd-1.rlib", "")]:
            os.makedirs(os.path.dirname(self.at(path)), exist_ok=True)
            with open(self.at(path), "w", encoding="utf-8") as f:
                f.write(text)
            os.chmod(self.at(path), 0o755)

    def run_it(self, *args, windows="", mac=""):
        """-> (exit code, what it printed, the commands cargo was given)"""
        asked = self.at("asked")
        open(asked, "w").close()
        env = {**os.environ, "PATH": self.at("bin") + ":" + os.environ["PATH"], "LIBS": self.at("libs"), "ASKED": asked,
               "HANGAR_LLVM": self.at("llvm"), "HANGAR_MAC_TOOLS": self.at("mac"), "CARGO_TARGET_DIR": self.at("target"),
               "ON_WINDOWS": windows, "ON_MAC": mac}
        r = subprocess.run([sys.executable, "-B", PROGRAM, *args], env=env, capture_output=True, text=True)
        self.assertEqual(r.stderr, "")
        with open(asked, encoding="utf-8") as f:
            return r.returncode, r.stdout, [line for line in f.read().splitlines() if "--version" not in line]

    def test_both_are_checked_without_our_server(self):
        code, said, asked = self.run_it("--workspace")
        self.assertEqual(code, 0, said)
        self.assertIn("Windows: compiles", said)
        self.assertIn("the Mac: compiles", said)
        self.assertEqual(len(asked), 2)
        for line in asked:
            self.assertIn("--workspace --exclude hangar-cloud --features hangar-webview/engine", line)

    def test_the_crates_a_change_reaches_alone(self):
        _, _, asked = self.run_it("-p", "hangar-cloud", "-p", "hangar-core")
        for line in asked:
            self.assertIn("-p hangar-core", line)
            self.assertNotIn("hangar-cloud", line)
            self.assertNotIn("hangar-webview", line)
        self.assertEqual(self.run_it("-p", "hangar-cloud")[::2], (0, []))

    def test_our_code_that_does_not_compile_is_red_and_the_other_system_is_still_told(self):
        why = "crates/hangar-node/src/carry.rs:12:5: error[E0433]: cannot find `unix`\nerror: could not compile `hangar-node` (lib)"
        code, said, _ = self.run_it("--workspace", windows=why)
        self.assertEqual(code, 1)
        self.assertIn("Windows: does not compile", said)
        self.assertIn("carry.rs:12:5", said)
        self.assertIn("the Mac: compiles", said)

    def test_what_is_not_this_code_s_doing_is_said_and_green(self):
        code, said, _ = self.run_it("--workspace", windows="error: failed to download the Windows headers")
        self.assertEqual(code, 0)
        self.assertIn("Windows: not checked", said)
        self.assertIn("failed to download", said)

    def test_a_machine_without_the_tools_passes_it_over(self):
        os.remove(self.at("mac/zig/zig"))
        code, said, asked = self.run_it("--workspace")
        self.assertEqual((code, len(asked)), (0, 1))
        self.assertIn("the Mac: not checked, this machine has no ", said)

    def test_the_mac_s_shaders_are_empty_files_made_when_they_are_missed(self):
        code, said, asked = self.run_it("--only", "mac", "--workspace", mac="shaders")
        self.assertEqual((code, len(asked)), (0, 2), said)
        self.assertIn("the Mac: compiles", said)


if __name__ == "__main__":
    unittest.main()
