#!/usr/bin/env python3
"""Test if the hub app creates correctly with supabase."""
import os
os.environ["PRIMARY_STORAGE"] = "supabase"
os.environ["SUPABASE_URL"] = "http://127.0.0.1:54321"
os.environ["SUPABASE_SERVICE_ROLE_KEY"] = "eyJhbG...81IU"
os.environ["SUPABASE_JWT_SECRET"] = "super-secret-jwt-token-with-at-least-32-characters-long"
os.environ["HUB_JWT_SECRET"] = "orovi-dev-hub-jwt-secret-do-not-use-in-production"
os.environ["OROVI_ENV"] = "development"
os.environ["LOG_LEVEL"] = "info"
os.environ["PYTHONPATH"] = "/home/imarchitasthana/Projects/Orovi/Orovi/hub/src"

from orovi.main import create_app
from orovi.config import Settings

# Verify settings are picked up
s = Settings()
print(f"PRIMARY_STORAGE: {s.primary_storage}")
print(f"uses_supabase: {s.uses_supabase}")

app = create_app()
print(f"App created: {app.title}")
for r in app.routes:
    if hasattr(r, 'path'):
        print(f"  Route: {r.path}")