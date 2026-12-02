"""Tests for the public beta waitlist endpoint and service.

Acceptance matrix:
valid email → 201 stored · invalid email → 422 · disposable domain →
422 · duplicate email → 200 ``already_registered`` (case-insensitive)
· rate-limited IP → 429 · store failure → 500 envelope · SMTP
configured → ``email_sent`` truthful in every direction (sent / not
configured / send fails / duplicate does not resend).
"""

from __future__ import annotations

from typing import Any

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from httpx import Response

from orovi.config import Settings


class FakeSMTP:
    """Records sends without touching the network."""

    sent: list[str] = []

    def __init__(self, host: str, port: int, timeout: float = 10.0) -> None:
        self.host = host
        self.port = port

    def __enter__(self) -> FakeSMTP:
        return self

    def __exit__(self, *args: Any) -> None:
        return None

    def starttls(self) -> None:
        return None

    def login(self, user: str, password: str) -> None:
        return None

    def send_message(self, message: Any) -> None:
        FakeSMTP.sent.append(str(message["To"]))


class FakeSMTPModule:
    SMTP = FakeSMTP


class FailingSMTP:
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        raise ConnectionRefusedError("SMTP refused (test)")


class FailingSMTPModule:
    SMTP = FailingSMTP


def make_settings(tmp_path, **overrides: Any) -> Settings:
    base: dict[str, Any] = {
        "database_url": f"sqlite:///{tmp_path / 'orovi_test.db'}",
        "supabase_jwt_secret": "test-supabase-secret",
        "hub_jwt_secret": "test-hub-secret",
        "primary_storage": "local",
        "smtp_host": None,
        "smtp_user": None,
        "smtp_password": None,
        "orovi_env": "development",
    }
    base.update(overrides)
    return Settings(**base)


def make_app(settings: Settings) -> FastAPI:
    from orovi.main import create_app

    return create_app(settings)


def signup(client: TestClient, email: str, ref: str | None = None) -> Response:
    body: dict[str, Any] = {"email": email}
    if ref:
        body["referral_code"] = ref
    return client.post("/api/v1/waitlist/signup", json=body)


@pytest.fixture
def app(tmp_path) -> FastAPI:
    FakeSMTP.sent = []
    return make_app(make_settings(tmp_path))


@pytest.fixture
def client(app: FastAPI) -> TestClient:
    return TestClient(app, raise_server_exceptions=False)


class TestEmailValidation:
    def test_valid_email_creates_entry(self, client: TestClient) -> None:
        response = signup(client, "founder@example.com")
        assert response.status_code == 201
        payload = response.json()["data"]
        assert payload["already_registered"] is False
        assert payload["status"] == "pending"
        assert payload["email"] == "founder@example.com"
        assert len(payload["referral_code"]) == 16
        assert payload["email_sent"] is False  # no SMTP configured

    def test_email_normalised_lowercase_and_trimmed(self, client: TestClient) -> None:
        response = signup(client, "  Test.User@Example.COM ")
        assert response.status_code == 201
        assert response.json()["data"]["email"] == "test.user@example.com"

    def test_invalid_email_rejected(self, client: TestClient) -> None:
        for bad in ("not-an-email", "no-at-sign.net", "@nodomain", "x@y..com"):
            response = signup(client, bad)
            assert response.status_code == 422, bad
            assert "error" in response.json()

    def test_missing_email_rejected(self, client: TestClient) -> None:
        response = client.post("/api/v1/waitlist/signup", json={})
        assert response.status_code == 422

    def test_disposable_domain_rejected(self, client: TestClient) -> None:
        response = signup(client, "spam@mailinator.com")
        assert response.status_code == 422

    def test_overlong_email_rejected(self, client: TestClient) -> None:
        response = signup(client, "a" * 300 + "@example.com")
        assert response.status_code == 422


class TestDuplicates:
    def test_duplicate_email_returns_already_registered(self, client: TestClient) -> None:
        first = signup(client, "dup@example.com")
        assert first.status_code == 201
        second = signup(client, "dup@example.com")
        assert second.status_code == 200
        payload = second.json()["data"]
        assert payload["already_registered"] is True
        assert payload["id"] == first.json()["data"]["id"]

    def test_duplicate_is_case_insensitive(self, client: TestClient) -> None:
        assert signup(client, "case@example.com").status_code == 201
        assert signup(client, "CASE@example.com").status_code == 200

    @pytest.mark.asyncio
    async def test_only_one_row_stored_for_duplicates(
        self, app: FastAPI, client: TestClient
    ) -> None:
        signup(client, "once@example.com")
        signup(client, "once@example.com")
        signup(client, "ONCE@example.com")
        store = app.state.container.primary_store
        rows = await store.list("beta_waitlist", filters={"email": "once@example.com"})
        assert len(rows) == 1


class TestRateLimit:
    def test_rate_limit_blocks_after_max(self, client: TestClient) -> None:
        # 5 signups/hour for the same IP; TestClient is always
        # "testclient" so every call shares one bucket.
        codes = [signup(client, f"user{i}@example.com").status_code for i in range(7)]
        assert codes[:5] == [201] * 5
        assert codes[5:] == [429, 429]

    def test_rate_limited_response_shape(self, client: TestClient) -> None:
        for i in range(5):
            signup(client, f"rl{i}@example.com")
        response = signup(client, "rl-extra@example.com")
        assert response.status_code == 429
        assert response.json()["error"]["code"] == "rate_limited"


class TestReferrals:
    def test_referral_code_round_trip(self, client: TestClient) -> None:
        first = signup(client, "referrer@example.com")
        code = first.json()["data"]["referral_code"]
        second = signup(client, "friend@example.com", ref=code)
        assert second.status_code == 201
        assert second.json()["data"]["referred_by"] == "referrer@example.com"

    def test_unknown_referral_code_is_ignored(self, client: TestClient) -> None:
        response = signup(client, "friend2@example.com", ref="does-not-exist")
        assert response.status_code == 201
        assert response.json()["data"]["referred_by"] is None


class TestServerStates:
    def test_store_failure_yields_500_envelope(self, app: FastAPI) -> None:
        class ExplodingStore:
            async def insert(self, table: str, record: dict) -> dict:
                raise RuntimeError("database exploded")

            async def list(self, table: str, filters: dict | None = None):
                return []

        app.state.container.waitlist_service._store = ExplodingStore()
        app.state.container.waitlist_service._referral_service.store = ExplodingStore()
        client = TestClient(app, raise_server_exceptions=False)
        response = signup(client, "boom@example.com")
        assert response.status_code == 500
        assert response.json()["error"]["code"] == "internal_error"


class TestEmailStates:
    def _smtp_app(self, tmp_path, failing: bool = False) -> FastAPI:
        settings = make_settings(
            tmp_path,
            smtp_host="smtp.test",
            smtp_user="orovilife@gmail.com",
            smtp_password="x" * 16,
            waitlist_from_email="Orovi <orovilife@gmail.com>",
        )
        application = make_app(settings)
        application.state.container.waitlist_service._smtp_sender = (
            FailingSMTPModule if failing else FakeSMTPModule
        )
        return application

    def test_email_sent_true_when_smtp_configured(self, tmp_path) -> None:
        FakeSMTP.sent = []
        client = TestClient(self._smtp_app(tmp_path))
        response = signup(client, "mailme@example.com")
        assert response.status_code == 201
        payload = response.json()["data"]
        assert payload["email_sent"] is True
        assert "mailme@example.com" in FakeSMTP.sent

    def test_email_not_claimed_when_smtp_send_fails(self, tmp_path) -> None:
        client = TestClient(self._smtp_app(tmp_path, failing=True), raise_server_exceptions=False)
        response = signup(client, "stillworks@example.com")
        # Signup SUCCEEDS even though the email layer is broken —
        # row stored, email_sent truthfully False.
        assert response.status_code == 201
        assert response.json()["data"]["email_sent"] is False

    def test_duplicate_does_not_resend_email(self, tmp_path) -> None:
        FakeSMTP.sent = []
        client = TestClient(self._smtp_app(tmp_path))
        signup(client, "onceonly@example.com")
        second = signup(client, "onceonly@example.com")
        assert second.status_code == 200
        assert second.json()["data"]["email_sent"] is False
        assert len(FakeSMTP.sent) == 1


class TestThankYouEmailContent:
    def test_email_mentions_contact_and_referral(self, tmp_path) -> None:
        settings = make_settings(
            tmp_path,
            smtp_host="smtp.test",
            smtp_user="orovilife@gmail.com",
            smtp_password="x" * 16,
        )
        application = make_app(settings)
        captured: dict[str, Any] = {}

        class CapturingSMTP(FakeSMTP):
            def send_message(self, message: Any) -> None:
                captured["body"] = message.get_content()
                captured["subject"] = str(message["Subject"])
                captured["to"] = str(message["To"])

        class CapturingModule:
            SMTP = CapturingSMTP

        application.state.container.waitlist_service._smtp_sender = CapturingModule
        client = TestClient(application)
        response = signup(client, "content@example.com")
        code = response.json()["data"]["referral_code"]
        assert "orovilife@gmail.com" in captured["body"]
        assert code in captured["body"]
        assert captured["to"] == "content@example.com"


class TestColourVotes:
    def test_name_and_vote_persist_and_cannot_be_replaced(self, client):
        body = {
            "email": " Voter@Example.com ",
            "name": " Alex ",
            "preferred_theme": "charcoal_sage",
        }
        response = client.post("/api/v1/waitlist/signup", json=body)
        assert response.status_code == 201
        assert response.json()["data"]["vote_recorded"] is True
        assert "name" not in response.json()["data"]
        second = client.post(
            "/api/v1/waitlist/signup",
            json={**body, "name": "Other", "preferred_theme": "ivory_forest"},
        )
        assert second.status_code == 200
        assert second.json()["data"]["vote_recorded"] is False
        import asyncio

        rows = asyncio.run(client.app.state.container.primary_store.list("beta_waitlist"))
        assert len(rows) == 1
        assert rows[0]["name"] == "Alex"
        assert rows[0]["preferred_theme"] == "charcoal_sage"
        assert client.get("/api/v1/waitlist/count").json()["data"] == {"count": 1}

    def test_legacy_signup_can_cast_first_vote(self, client):
        signup(client, "legacy@example.com")
        body = {
            "email": "legacy@example.com",
            "name": "Alex",
            "preferred_theme": "midnight_lavender",
        }
        response = client.post("/api/v1/waitlist/signup", json=body)
        assert response.status_code == 200
        assert response.json()["data"]["vote_recorded"] is True
        assert (
            client.post("/api/v1/waitlist/signup", json=body).json()["data"]["vote_recorded"]
            is False
        )

    @pytest.mark.parametrize(
        "extra",
        [
            {"name": "Alex"},
            {"preferred_theme": "charcoal_sage"},
            {"name": "  ", "preferred_theme": "ivory_forest"},
            {"name": "Alex", "preferred_theme": "anything"},
            {"name": "x" * 81, "preferred_theme": "charcoal_sage"},
        ],
    )
    def test_invalid_vote_rejected(self, client, extra):
        response = client.post(
            "/api/v1/waitlist/signup", json={"email": "invalidvote@example.com", **extra}
        )
        assert response.status_code == 422
        assert client.get("/api/v1/waitlist/count").json()["data"] == {"count": 0}
