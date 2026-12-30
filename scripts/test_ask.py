import shutil
import subprocess
import unittest
from pathlib import Path


class AskTest(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "needs node")
    def test_the_search_finds_the_right_line(self):
        run = subprocess.run(["node", str(Path(__file__).with_name("ask.test.mjs"))], capture_output=True, text=True, timeout=30)
        self.assertEqual(run.returncode, 0, run.stderr)


if __name__ == "__main__":
    unittest.main()
