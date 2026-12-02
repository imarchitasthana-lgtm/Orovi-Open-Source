#!/usr/bin/env python3
"""
Token Drift Detection
Compares generated token files with committed versions to detect drift.
Run in CI to ensure tokens.json is the single source of truth.
"""

from __future__ import annotations

import filecmp
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).parent.parent


def run_build() -> int:
    """Run the token build script"""
    result = subprocess.run(
        [sys.executable, "scripts/build-tokens.py"],
        cwd=ROOT,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        print(f"Build failed:\n{result.stdout}\n{result.stderr}")
        return result.returncode
    return 0


def check_drift() -> list[str]:
    """Check if generated files differ from committed versions"""
    # Files to check
    files_to_check = [
        ROOT / "web" / "app" / "tokens.generated.css",
        ROOT / "theme.css",
        ROOT / "web" / "tailwind.config.ts",
    ]

    drift_files = []

    with tempfile.TemporaryDirectory() as tmpdir:
        tmpdir_path = Path(tmpdir)

        # Generate fresh files to temp directory
        # We need to run build-tokens.py but output to temp dir
        # For simplicity, we'll compare by running build and checking git status

        # Run build
        result = subprocess.run(
            [sys.executable, "scripts/build-tokens.py"],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )

        if result.returncode != 0:
            print(f"Build failed: {result.stderr}")
            return ["BUILD_FAILED"]

        # Check git status for modified files
        git_status = subprocess.run(
            ["git", "status", "--porcelain"],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )

        for line in git_status.stdout.strip().split("\n"):
            if line and any(f in line for f in ["tokens.generated.css", "theme.css", "tailwind.config.ts"]):
                drift_files.append(line.strip())

    return drift_files


def main() -> int:
    print("Checking for token drift...")

    # First ensure we can build
    if run_build() != 0:
        return 1

    drift = check_drift()

    if drift:
        print("❌ TOKEN DRIFT DETECTED!")
        print("The following files have uncommitted changes after token generation:")
        for f in drift:
            print(f"  {f}")
        print("\nRun 'python scripts/build-tokens.py' and commit the changes.")
        return 1

    print("✅ No token drift detected")
    return 0


if __name__ == "__main__":
    sys.exit(main())
