"""Shared pytest fixtures."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta

import jwt
import pytest
from fastapi.testclient import TestClient

from orovi.config import Settings
from orovi.main import create_app


def create_test_token(user_id: str | uuid.UUID, email: str = "test@example.com") -> str:
    """Create a fake Supabase JWT for testing."""
    now = datetime.now(UTC)
    payload = {
        "sub": str(user_id),
        "email": email,
        "role": "authenticated",
        "aud": "authenticated",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=1)).timestamp()),
    }
    return jwt.encode(payload, "test-supabase-secret", algorithm="HS256")


@pytest.fixture
def settings(tmp_path):
    """Return a settings object bound to a temporary SQLite database."""
    db_path = tmp_path / "orovi_test.db"
    return Settings(
        DATABASE_URL=f"sqlite:///{db_path}",
        SUPABASE_JWT_SECRET="test-supabase-secret",
        HUB_JWT_SECRET="test-hub-secret",
        PRIMARY_STORAGE="local",
        OROVI_ENV="development",
    )


@pytest.fixture
def client(settings):
    """Yield a TestClient for a freshly created FastAPI app."""
    app = create_app(settings)
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def auth_headers():
    """Return headers with a valid fake token."""
    return {"Authorization": f"Bearer {create_test_token(uuid.uuid4())}"}
