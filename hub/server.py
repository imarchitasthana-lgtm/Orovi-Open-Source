"""Hosted entrypoint; Supabase is authoritative, SQLite is an ephemeral cache."""

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "src"))

if os.environ.get("VERCEL"):
    os.environ["OROVI_ENV"] = "production"
    os.environ["PRIMARY_STORAGE"] = "supabase"
    os.environ["DATABASE_URL"] = "sqlite:////tmp/orovi-cache.db"
    # Reuse the integration's existing server-only configuration in the cloud.
    os.environ["SUPABASE_URL"] = os.environ["NEXT_PUBLIC_SUPABASE_URL"]
    os.environ["SUPABASE_ANON_KEY"] = os.environ["NEXT_PUBLIC_SUPABASE_ANON_KEY"]

from orovi.main import app  # noqa: E402,F401
