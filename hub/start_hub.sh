#!/usr/bin/env bash
# Settings reads hub/.env; keep credentials out of launch scripts.
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
exec .venv/bin/python -m uvicorn orovi.main:app --host 127.0.0.1 --port 8000
