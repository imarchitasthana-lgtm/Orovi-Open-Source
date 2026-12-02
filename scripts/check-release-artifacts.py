#!/usr/bin/env python3
"""Fail when files unsafe for the public source repository are tracked."""
from __future__ import annotations
import subprocess
import sys
from pathlib import Path

NAMES = {"profiles.local.json", "victim-fixture.local.json", "orovi.db", "test_widgets.db"}
PARTS = {"footage", ".playwright-cli", "output"}
SUFFIXES = (".db", ".sqlite", ".sqlite3", "-backup")

def main() -> int:
    root = Path(__file__).resolve().parents[1]
    files = subprocess.check_output(["git", "ls-files", "-z"], cwd=root).decode().split("\0")
    bad = [raw for raw in filter(None, files) if Path(raw).name in NAMES or
           any(part in PARTS for part in Path(raw).parts) or Path(raw).name.endswith(SUFFIXES)]
    if bad:
        print("Unsafe release artifacts are tracked:\n" + "\n".join(f"- {x}" for x in bad), file=sys.stderr)
        return 1
    print(f"Checked {len(list(filter(None, files)))} tracked files; no forbidden artifacts found.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
