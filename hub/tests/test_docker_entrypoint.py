"""Regression tests for hub/docker-entrypoint.sh migration URL resolution.

The real entrypoint script is executed with stubbed ``alembic`` and ``python``
on ``PATH``. The stub ``alembic`` records the ``ALEMBIC_DATABASE_URL`` it sees
(the value the entrypoint exported for the migration run) and exits 0; the
stub ``python`` exits 0 immediately so the script reaches its ``exec`` line
without starting uvicorn.
"""

from __future__ import annotations

import os
import subprocess
import textwrap
from pathlib import Path

import pytest

HUB = Path(__file__).resolve().parent.parent
SCRIPT = HUB / "docker-entrypoint.sh"

SUPABASE_CREDS = {
    "SUPABASE_SERVICE_ROLE_KEY": "test-service-role-key",
    "SUPABASE_JWT_SECRET": "test-supabase-jwt-secret",
}


@pytest.fixture
def stubbed_path(tmp_path):
    """Return a PATH prefix whose ``alembic`` echoes the migration URL."""
    alembic_url_out = tmp_path / "alembic-url.txt"
    stubs = tmp_path / "stubs"
    stubs.mkdir()
    (stubs / "alembic").write_text(
        textwrap.dedent(
            f"""\
            #!/bin/sh
            printf '%s\\n' "${{ALEMBIC_DATABASE_URL:-<unset>}}" > {alembic_url_out}
            exit 0
            """
        )
    )
    (stubs / "alembic").chmod(0o755)
    (stubs / "python").write_text("#!/bin/sh\nexit 0\n")
    (stubs / "python").chmod(0o755)
    env = os.environ.copy()
    env["PATH"] = str(stubs) + os.pathsep + env.get("PATH", "")
    return env, alembic_url_out


def run_entrypoint(extra_env, stubbed_path):
    env, alembic_url_out = stubbed_path
    env.update(extra_env)
    return subprocess.run(
        ["bash", str(SCRIPT)],
        env=env,
        cwd=HUB,
        capture_output=True,
        text=True,
    ), alembic_url_out


def test_explicit_alembic_database_url_is_used_verbatim(stubbed_path):
    url = "postgresql+psycopg2://alembic:secret@scratch.example.com:5432/scratch_db"
    proc, out = run_entrypoint(
        {"ALEMBIC_DATABASE_URL": url, "PRIMARY_STORAGE": "supabase"}, stubbed_path
    )
    assert proc.returncode == 0, proc.stderr
    assert out.read_text().strip() == url


def test_explicit_alembic_database_url_wins_for_local_storage(stubbed_path):
    url = "postgresql+psycopg2://alembic:secret@scratch.example.com:5432/scratch_db"
    proc, out = run_entrypoint({"ALEMBIC_DATABASE_URL": url}, stubbed_path)
    assert proc.returncode == 0, proc.stderr
    assert out.read_text().strip() == url


def test_docker_supabase_uses_reachable_service_host(stubbed_path):
    proc, out = run_entrypoint(
        {"PRIMARY_STORAGE": "supabase", "SUPABASE_URL": "http://supabase:54321", **SUPABASE_CREDS},
        stubbed_path,
    )
    assert proc.returncode == 0, proc.stderr
    assert (
        out.read_text().strip()
        == "postgresql+psycopg2://postgres:postgres@supabase:54322/postgres"
    )


def test_loopback_supabase_uses_127_0_0_1(stubbed_path):
    proc, out = run_entrypoint(
        {"PRIMARY_STORAGE": "supabase", "SUPABASE_URL": "http://127.0.0.1:54321", **SUPABASE_CREDS},
        stubbed_path,
    )
    assert proc.returncode == 0, proc.stderr
    assert (
        out.read_text().strip() == "postgresql+psycopg2://postgres:postgres@127.0.0.1:54322/postgres"
    )


def test_hosted_supabase_without_postgres_url_fails_closed(stubbed_path):
    proc, out = run_entrypoint(
        {
            "PRIMARY_STORAGE": "supabase",
            "SUPABASE_URL": "https://my-project.supabase.co",
            **SUPABASE_CREDS,
        },
        stubbed_path,
    )
    assert proc.returncode != 0, "hosted Supabase without POSTGRES_URL must fail"
    # SQLite must not be a silent fallback: alembic never ran.
    assert not out.exists() or out.read_text().strip() == "<unset>"


def test_supabase_with_no_urls_fails_closed(stubbed_path):
    proc, out = run_entrypoint(
        {"PRIMARY_STORAGE": "supabase", **SUPABASE_CREDS}, stubbed_path
    )
    assert proc.returncode != 0
    assert not out.exists() or out.read_text().strip() == "<unset>"


def test_local_storage_falls_back_to_database_url(stubbed_path):
    proc, out = run_entrypoint(
        {"PRIMARY_STORAGE": "local", "DATABASE_URL": "sqlite:////tmp/orovi-fallback.db"},
        stubbed_path,
    )
    assert proc.returncode == 0, proc.stderr
    assert out.read_text().strip() == "sqlite:////tmp/orovi-fallback.db"


def test_local_storage_uses_default_sqlite_url(stubbed_path):
    proc, out = run_entrypoint({}, stubbed_path)
    assert proc.returncode == 0, proc.stderr
    assert out.read_text().strip() == "sqlite:////app/data/orovi.db"
