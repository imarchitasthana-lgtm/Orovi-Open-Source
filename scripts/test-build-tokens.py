"""Regression checks for the token generator's application-style boundary."""

import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


class TokenBuildTests(unittest.TestCase):
    def test_generation_preserves_application_styles_and_is_repeatable(self):
        source = Path(__file__).resolve().parent.parent
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "scripts").mkdir()
            (root / "web/app").mkdir(parents=True)
            shutil.copy(source / "scripts/build-tokens.py", root / "scripts")
            shutil.copy(source / "tokens.json", root)
            styles = (source / "web/app/globals.css").read_bytes()
            (root / "web/app/globals.css").write_bytes(styles)
            outputs = ["web/app/tokens.generated.css", "theme.css", "web/tailwind.config.ts"]
            previous = None
            for _ in range(2):
                subprocess.run([sys.executable, str(root / "scripts/build-tokens.py")],
                               check=True, capture_output=True)
                self.assertEqual((root / "web/app/globals.css").read_bytes(), styles)
                generated = [(root / path).read_bytes() for path in outputs]
                if previous is not None:
                    self.assertEqual(generated, previous)
                previous = generated
            self.assertIn(b"--color-bg-base:", generated[0])
            self.assertIn(b"@tailwind utilities;", styles)
            self.assertIn(b".landing-button", styles)


if __name__ == "__main__":
    unittest.main()
