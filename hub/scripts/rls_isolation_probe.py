#!/usr/bin/env python3
"""Adversarial RLS / user-isolation probe for the local Supabase stack.

Signs two real end-user JWTs (the same HS256 shape GoTrue issues) and then
tries, as user A, to reach user B's rows through PostgREST — the exact path a
browser would take. Service-role access is used only to seed and to establish
ground truth.

Run from the repository root:
    python3 hub/scripts/rls_isolation_probe.py

Exits non-zero if any isolation guarantee is violated. Never prints a secret.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import pathlib
import sys
import time
import urllib.error
import urllib.request
import uuid

ROOT = pathlib.Path(__file__).resolve().parents[2]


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

if not all((url, anon, service, secret)):
    sys.exit("missing SUPABASE_URL / anon / service_role / JWT secret in env files")

REST = f"{url.rstrip('/')}/rest/v1"


def b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


def sign(sub: str) -> str:
    """Mint an HS256 token shaped exactly like a GoTrue session token."""
    now = int(time.time())
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "sub": sub,
        "aud": "authenticated",
        "role": "authenticated",
        "iat": now,
        "exp": now + 3600,
    }
    signing_input = f"{b64(json.dumps(header, separators=(',', ':')).encode())}." + b64(
        json.dumps(payload, separators=(",", ":")).encode()
    )
    sig = hmac.new(secret.encode(), signing_input.encode(), hashlib.sha256).digest()
    return f"{signing_input}.{b64(sig)}"


def request(method: str, path: str, token: str, key: str, body: object = None) -> tuple[int, str]:
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(f"{REST}/{path}", data=data, method=method)
    req.add_header("apikey", key)
    req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Content-Type", "application/json")
    req.add_header("Prefer", "return=representation")
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return resp.status, resp.read().decode()
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read().decode()


user_a, user_b = str(uuid.uuid4()), str(uuid.uuid4())
token_a, token_b = sign(user_a), sign(user_b)
household = str(uuid.uuid4())

results: list[tuple[str, bool, str]] = []


def check(label: str, ok: bool, detail: str = "") -> None:
    results.append((label, ok, detail))
    print(f"{'PASS' if ok else 'FAIL'}  {label}" + (f"  ({detail})" if detail else ""))


# --- seed as service_role (ground truth) -----------------------------------
STAMP = time.strftime("%Y-%m-%dT%H:%M:%S+00:00", time.gmtime())
SYNC = {"created_at": STAMP, "updated_at": STAMP, "sync_version": 1, "sync_status": "synced"}

request("POST", "households", service, service, {"id": household, "name": "Probe Household", **SYNC})

# profiles.id IS auth.uid(), so these rows are what the FKs on tasks point at.
for user, label in ((user_a, "probe-a"), (user_b, "probe-b")):
    status, body = request(
        "POST",
        "profiles",
        service,
        service,
        {
            "id": user,
            "email": f"{label}@probe.invalid",
            "display_name": label,
            "role": "member",
            "timezone": "UTC",
            "locale": "en",
            "household_id": household,
            **SYNC,
        },
    )
    if status >= 300:
        sys.exit(f"profile seed failed for {label}: {status} {body[:300]}")
    request(
        "POST",
        "household_members",
        service,
        service,
        {
            "id": str(uuid.uuid4()),
            "household_id": household,
            "profile_id": user,
            "role": "member",
            **SYNC,
        },
    )
# NOTE: every NOT NULL column is supplied explicitly because these tables
# currently carry no server-side defaults (see docs/OROVI-SUPABASE.md
# "Remaining gaps"). A browser client would have to send all of them too.
def task_row(owner: str, title: str) -> dict[str, object]:
    stamp = STAMP
    return {
        "id": str(uuid.uuid4()),
        "household_id": household,
        "owner_id": owner,
        "created_by_id": owner,
        "assigned_to_id": owner,
        "title": title,
        "task_type": "project",
        "priority": "medium",
        "status": "pending",
        "progress_percent": 0,
        "recurrence_freq": "none",
        "is_private_note": False,
        "created_at": stamp,
        "updated_at": stamp,
        "sync_version": 1,
        "sync_status": "synced",
    }


for user, title in ((user_a, "A private task"), (user_b, "B private task")):
    status, body = request("POST", "tasks", service, service, task_row(user, title))
    if status >= 300:
        sys.exit(f"seed failed for {title}: {status} {body[:300]}")

status, body = request(
    "GET", "tasks?select=id,owner_id,title", service, service
)
check("service_role can read all probe rows", status == 200, f"HTTP {status}")
seeded = json.loads(body) if status == 200 else []
a_ids = [r["id"] for r in seeded if r["owner_id"] == user_a]
b_ids = [r["id"] for r in seeded if r["owner_id"] == user_b]
check("ground truth seeded for both users", bool(a_ids) and bool(b_ids))

# --- anon must be able to do nothing --------------------------------------
status, _ = request("GET", "tasks?select=id", anon, anon)
check("anon cannot read tasks at all", status in (401, 403), f"HTTP {status}")

# --- user A: reads --------------------------------------------------------
status, body = request("GET", "tasks?select=id,owner_id", token_a, anon)
rows = json.loads(body) if status == 200 else []
check("A can read their own tasks", status == 200 and any(r["id"] in a_ids for r in rows))
check("A sees ONLY their own rows", all(r["owner_id"] == user_a for r in rows), f"{len(rows)} rows")

# --- user A: direct access to B's row ------------------------------------
status, body = request("GET", f"tasks?select=id,title&id=eq.{b_ids[0]}", token_a, anon)
rows = json.loads(body) if status == 200 else []
check("A cannot SELECT B's row by id", status == 200 and rows == [], f"HTTP {status} {len(rows)} rows")

status, body = request(
    "PATCH", f"tasks?id=eq.{b_ids[0]}", token_a, anon, {"title": "hijacked by A"}
)
check("A cannot UPDATE B's row", status >= 300 or body in ("[]", ""), f"HTTP {status}")

status, body = request("DELETE", f"tasks?id=eq.{b_ids[0]}", token_a, anon)
check("A cannot DELETE B's row", status >= 300 or body in ("[]", ""), f"HTTP {status}")

# --- user A: forging ownership on insert ---------------------------------
status, body = request(
    "POST",
    "tasks",
    token_a,
    anon,
    task_row(user_b, "inserted by A but owned by B"),
)
check("A cannot INSERT a row owned by B", status >= 300, f"HTTP {status}")

# --- B's row must be untouched -------------------------------------------
status, body = request("GET", f"tasks?select=title&id=eq.{b_ids[0]}", service, service)
rows = json.loads(body) if status == 200 else []
check(
    "B's row survived every attack unchanged",
    len(rows) == 1 and rows[0]["title"] == "B private task",
    rows[0]["title"] if rows else "missing",
)

# --- cross-check the count RPC still works for anon ----------------------
status, _ = request("POST", "rpc/waitlist_count", anon, anon, {})
check("anon waitlist counter RPC still reachable", status == 200, f"HTTP {status}")

# --- cleanup -------------------------------------------------------------
for task_id in a_ids + b_ids:
    request("DELETE", f"tasks?id=eq.{task_id}", service, service)
request("DELETE", f"household_members?household_id=eq.{household}", service, service)
request("DELETE", f"profiles?id=in.({user_a},{user_b})", service, service)
request("DELETE", f"households?id=eq.{household}", service, service)

failed = [label for label, ok, _ in results if not ok]
print(f"\n{len(results) - len(failed)}/{len(results)} checks passed")
if failed:
    print("VIOLATIONS: " + "; ".join(failed))
    sys.exit(1)
print("All isolation guarantees held.")
