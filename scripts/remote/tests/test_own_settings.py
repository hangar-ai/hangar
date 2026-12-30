"""A computer that builds in its own container never rents because a call forgot to say so."""
import importlib.util
import os
import tempfile
import unittest

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("hangar_rbuild_own", os.path.join(HERE, "hangar_rbuild.py"))
rbuild = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rbuild)


class OwnSettings(unittest.TestCase):
    def setUp(self):
        home = tempfile.TemporaryDirectory()
        self.addCleanup(home.cleanup)
        self.home = home.name

    def says(self, text):
        folder = os.path.join(self.home, ".local", "state", "hangar-rbuild")
        os.makedirs(folder, exist_ok=True)
        with open(os.path.join(folder, "env"), "w", encoding="utf-8") as f:
            f.write(text)

    def test_a_call_that_names_no_machine_takes_them(self):
        self.says("# this computer\nHANGAR_RBUILD_VASTAI=$HOME/own/vastai\nHANGAR_RBUILD_LANES=2\nPATH=/nowhere\nodd\n")
        self.assertEqual(rbuild.own_settings({}, self.home),
                         {"HANGAR_RBUILD_VASTAI": self.home + "/own/vastai", "HANGAR_RBUILD_LANES": "2"})
        self.assertEqual(rbuild.own_settings({"HANGAR_RBUILD_LANES": "1"}, self.home),
                         {"HANGAR_RBUILD_VASTAI": self.home + "/own/vastai"})

    def test_a_call_that_names_its_machine_takes_none(self):
        self.says("HANGAR_RBUILD_VASTAI=/own/vastai\nHANGAR_RBUILD_LANES=2\n")
        for name in ("VASTAI", "STATE", "LABEL"):
            self.assertEqual(rbuild.own_settings({"HANGAR_RBUILD_" + name: "x"}, self.home), {}, name)

    def test_without_the_file_nothing_changes(self):
        self.assertEqual(rbuild.own_settings({}, self.home), {})


if __name__ == "__main__":
    unittest.main()
