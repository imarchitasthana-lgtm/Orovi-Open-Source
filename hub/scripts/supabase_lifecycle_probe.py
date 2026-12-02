#!/usr/bin/env python3
"""End-to-end lifecycle probe against a running hub on Supabase Postgres.

Proves the whole chain the audit found broken:

    JWT -> hub -> PRIMARY_STORAGE=supabase -> PostgREST -> Postgres

and, critically, that the write does **not** land in the local SQLite file.
That confusion — a hub configured for Supabase whose data was actually being
written to SQLite — is the defect this whole workstream started from.

The hub has no login route: it verifies Supabase-issued JWTs. This script
therefore mints a token with the project's JWT secret (the same HS256 shape
GoTrue issues) and provisions the matching profile row, which is exactly how
``AuthService`` derives ``profile_id`` from the ``sub`` claim.

Usage (with the hub listening on --port):
    python3 hub/scripts/supabase_lifecycle_probe.py 8011

Exits non-zero on the first violated expectation.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import pathlib
import sqlite3
import subprocess
import sys
import time
import urllib.error
import urllib.request
import uuid

ROOT = pathlib.Path(__file__).resolve().parents[2]
PORT = sys.argv[1] if len(sys.argv) > 1 else "8011"
BASE = f"http://127.0.0.1:{PORT}/api/v1"


def load_env(path: pathlib.Path) -> dict[str, str]:
    values: dict[str, str] = {}
    if not path.exists():
        return values
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        values[key.strip()] = value.strip().strip('"').strip("'")
    return values


hub_env = load_env(ROOT / "hub" / ".env")
web_env = load_env(ROOT / "web" / ".env.local")

url = web_env.get("NEXT_PUBLIC_SUPABASE_URL") or hub_env.get("SUPABASE_URL") or ""
anon = web_env.get("NEXT_PUBLIC_SUPABASE_ANON_KEY") or hub_env.get("SUPABASE_ANON_KEY") or ""
service = hub_env.get("SUPABASE_SERVICE_ROLE_KEY") or ""
secret = hub_env.get("SUPABASE_JWT_SECRET") or ""
sqlite_path = ROOT / "hub" / "orovi.db"

if not all((url, anon, service, secret)):
    sys.exit("missing SUPABASE_URL / anon / service_role / JWT secret")

REST = f"{url.rstrip('/')}/rest/v1"


def b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


def mint(sub: str) -> str:
    now = int(time.time())
    signing_input = (
        f"{b64(json.dumps({'alg': 'HS256', 'typ': 'JWT'}, separators=(',', ':')).encode())}."
        f"{b64(json.dumps({'sub': sub, 'aud': 'authenticated', 'role': 'authenticated', 'iat': now, 'exp': now + 3600}, separators=(',', ':')).encode())}"
    )
    sig = hmac.new(secret.encode(), signing_input.encode(), hashlib.sha256).digest()
    return f"{signing_input}.{b64(sig)}"


def call(
    method: str,
    url_: str,
    token: str | None = None,
    key: str | None = None,
    body: object = None,
    prefer: str | None = None,
) -> tuple[int, str]:
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url_, data=data, method=method)
    if key:
        req.add_header("apikey", key)
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Content-Type", "application/json")
    if prefer:
        req.add_header("Prefer", prefer)
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            return resp.status, resp.read().decode()
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read().decode()


def pg(sql: str) -> str:
    """Query the Supabase Postgres directly, bypassing PostgREST."""
    out = subprocess.run(
        [
            "docker",
            "exec",
            "supabase_db_hub",
            "psql",
            "-U",
            "postgres",
            "-d",
            "postgres",
            "-tAc",
            sql,
        ],
        capture_output=True,
        text=True,
        timeout=60,
    )
    return out.stdout.strip()


def sqlite(query: str, params: tuple[object, ...] = ()) -> list[tuple[object, ...]]:
    if not sqlite_path.exists():
        return []
    con = sqlite3.connect(str(sqlite_path))
    try:
        return list(con.execute(query, params))
    except sqlite3.Error:
        return []
    finally:
        con.close()


results: list[tuple[str, bool, str]] = []
uid = str(uuid.uuid4())
token = mint(uid)
household = str(uuid.uuid4())
stamp = time.strftime("%Y-%m-%dT%H:%M:%S+00:00", time.gmtime())
SYNC = {"created_at": stamp, "updated_at": stamp, "sync_version": 1, "sync_status": "synced"}


def check(label: str, ok: bool, detail: str = "") -> None:
    results.append((label, ok, detail))
    print(f"{'PASS' if ok else 'FAIL'}  {label}" + (f"  ({detail})" if detail else ""))


# --- 1. provision the authenticated identity ------------------------------
status, _ = call(
    "POST", f"{REST}/households", service, service, {"id": household, "name": "Lifecycle HH", **SYNC}
)
status, body = call(
    "POST",
    f"{REST}/profiles",
    service,
    service,
    {
        "id": uid,
        "email": "lifecycle@probe.invalid",
        "display_name": "Lifecycle Probe",
        "role": "member",
        "timezone": "UTC",
        "locale": "en",
        "household_id": household,
        **SYNC,
    },
)
check("profile provisioned for the authenticated identity", status < 300, f"HTTP {status} {body[:120]}")

# --- 2. hub reachable -----------------------------------------------------
status, body = call("GET", f"http://127.0.0.1:{PORT}/health")
check("hub /health responds", status == 200, f"HTTP {status}")

# --- 3. CREATE via the hub ------------------------------------------------
title = f"lifecycle-{uuid.uuid4().hex[:8]}"
status, body = call(
    "POST",
    f"{BASE}/tasks",
    token,
    anon,
    {"title": title, "task_type": "project", "priority": "medium"},
)
created = json.loads(body) if status < 300 and body.strip().startswith("{") else {}
task_id = created.get("id")
check("hub accepts an authenticated task create", status in (200, 201), f"HTTP {status} {body[:160]}")
check("created task carries an id", bool(task_id), str(task_id)[:36])

# --- 4. THE decisive assertion: it went to Postgres, not SQLite ----------
pg_rows = pg(f"select count(*) from tasks where title = '{title}';")
check("row exists in Supabase Postgres", pg_rows == "1", f"pg count={pg_rows}")

lite_rows = sqlite("select count(*) from tasks where title = ?", (title,))
lite_count = lite_rows[0][0] if lite_rows else 0
check("row did NOT leak into the local SQLite cache", lite_count == 0, f"sqlite count={lite_count}")

# --- 5. READ back through the hub ----------------------------------------
status, body = call("GET", f"{BASE}/tasks", token, anon)
listed = json.loads(body) if status == 200 else []
titles = [t.get("title") for t in listed] if isinstance(listed, list) else []
check("hub lists the new task back to its owner", title in titles, f"{len(titles)} tasks")

# --- 6. UPDATE ------------------------------------------------------------
status, body = call(
    "PATCH", f"{BASE}/tasks/{task_id}", token, anon, {"status": "completed", "progress_percent": 100}
)
check("hub accepts an authenticated task update", status < 300, f"HTTP {status} {body[:120]}")
pg_status = pg(f"select status from tasks where title = '{title}';")
check("update persisted to Postgres", pg_status == "completed", f"status={pg_status}")

# --- 7. session persistence: a NEW token for the same sub still sees it --
status, body = call("GET", f"{BASE}/tasks", mint(uid), anon)
listed = json.loads(body) if status == 200 else []
titles = [t.get("title") for t in listed] if isinstance(listed, list) else []
check("data survives a fresh session for the same user", title in titles)

# --- 8. DELETE ------------------------------------------------------------
status, body = call("DELETE", f"{BASE}/tasks/{task_id}", token, anon)
check("hub accepts an authenticated task delete", status < 300, f"HTTP {status} {body[:120]}")

# --- 9. cleanup ----------------------------------------------------------
call("DELETE", f"{REST}/tasks?title=eq.{title}", service, service)
call("DELETE", f"{REST}/profiles?id=eq.{uid}", service, service)
call("DELETE", f"{REST}/households?id=eq.{household}", service, service)

failed = [label for label, ok, _ in results if not ok]
print(f"\n{len(results) - len(failed)}/{len(results)} checks passed")
if failed:
    print("FAILURES: " + "; ".join(failed))
    sys.exit(1)
print("Full lifecycle verified against Supabase Postgres.")
