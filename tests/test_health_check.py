"""Unit tests for tools.operations.health_check (no network)."""

from __future__ import annotations

import json
import socket
import sys
import unittest
from unittest.mock import MagicMock

# Ensure the tools package is importable when run from the repo root.
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from tools.operations import health_check  # noqa: E402


class _FakeResponse:
    """Minimal fake urllib response object."""

    def __init__(self, body: bytes, status: int = 200, url: str = "", headers=None):
        self._body = body
        self.status = status
        self._url = url
        self.headers = headers or {}
        self.closed = False

    def geturl(self):
        return self._url

    def read(self, n=-1):
        if n < 0:
            return self._body
        chunk, self._body = self._body[:n], self._body[n:]
        return chunk

    def close(self):
        self.closed = True


def _make_opener(responses=None, error=None, timeout_error=False):
    """Build a fake opener callable for urlopen."""

    def opener(request, timeout=None):  # Accept timeout parameter
        if timeout_error:
            raise socket.timeout("timed out")
        if error is not None:
            raise error
        if responses is not None:
            return responses.pop(0)
        return _FakeResponse(b'{"data": {"status": "ok"}}')

    return opener


class TestValidateOrigin(unittest.TestCase):
    def test_default_https_origin(self):
        self.assertEqual(
            health_check.validate_origin("https://orovi-beta.vercel.app"),
            "https://orovi-beta.vercel.app",
        )

    def test_trailing_slash_stripped(self):
        self.assertEqual(
            health_check.validate_origin("https://example.com/"),
            "https://example.com",
        )

    def test_localhost_allowed(self):
        self.assertEqual(
            health_check.validate_origin("http://localhost"),
            "http://localhost",
        )
        self.assertEqual(
            health_check.validate_origin("http://localhost:8080/"),
            "http://localhost:8080",
        )

    def test_http_localhost_variants_allowed(self):
        self.assertEqual(
            health_check.validate_origin("http://127.0.0.1"),
            "http://127.0.0.1",
        )
        self.assertEqual(
            health_check.validate_origin("http://127.0.0.1:8080/"),
            "http://127.0.0.1:8080",
        )
        self.assertEqual(
            health_check.validate_origin("http://[::1]"),
            "http://[::1]",
        )
        self.assertEqual(
            health_check.validate_origin("http://[::1]:8080/"),
            "http://[::1]:8080",
        )

    def test_http_rejected(self):
        with self.assertRaises(health_check.HealthCheckError):
            health_check.validate_origin("http://example.com")

    def test_https_with_nonroot_path_rejected(self):
        with self.assertRaises(health_check.HealthCheckError):
            health_check.validate_origin("https://example.com/path")

    def test_https_with_query_rejected(self):
        with self.assertRaises(health_check.HealthCheckError):
            health_check.validate_origin("https://example.com?query=value")

    def test_https_with_fragment_rejected(self):
        with self.assertRaises(health_check.HealthCheckError):
            health_check.validate_origin("https://example.com#fragment")

    def test_https_with_credentials_rejected(self):
        with self.assertRaises(health_check.HealthCheckError):
            health_check.validate_origin("https://user:pass@example.com")

    def test_localhost_evil_com_rejected(self):
        with self.assertRaises(health_check.HealthCheckError):
            health_check.validate_origin("http://localhost.evil.com")

    def test_localhost_with_suffix_rejected(self):
        with self.assertRaises(health_check.HealthCheckError):
            health_check.validate_origin("http://localhost.notallowed.com")

    def test_localhost_with_prefix_rejected(self):
        with self.assertRaises(health_check.HealthCheckError):
            health_check.validate_origin("http://notlocalhost.localhost")


class TestCheckPath(unittest.TestCase):
    ORIGIN = "https://orovi-beta.vercel.app"

    def test_success_live(self):
        body = json.dumps({"data": {"status": "alive"}}).encode()
        result = health_check.check_path(_make_opener([_FakeResponse(body)]), self.ORIGIN, "/health/live")
        self.assertTrue(result["success"])
        self.assertEqual(result["status"], 200)
        self.assertIsNotNone(result["latency_ms"])

    def test_success_readiness(self):
        body = json.dumps({"data": {"status": "ready"}}).encode()
        result = health_check.check_path(_make_opener([_FakeResponse(body)]), self.ORIGIN, "/health/readiness")
        self.assertTrue(result["success"])

    def test_malformed_json(self):
        result = health_check.check_path(
            _make_opener([_FakeResponse(b"{not json")]), self.ORIGIN, "/health/live"
        )
        self.assertFalse(result["success"])
        self.assertEqual(result["status"], 200)

    def test_wrong_status_http(self):
        result = health_check.check_path(
            _make_opener([_FakeResponse(b'{"data":{"status":"alive"}}', status=500)]),
            self.ORIGIN,
            "/health/live",
        )
        self.assertFalse(result["success"])
        self.assertEqual(result["status"], 500)

    def test_wrong_data_status(self):
        body = json.dumps({"data": {"status": "dead"}}).encode()
        result = health_check.check_path(
            _make_opener([_FakeResponse(body)]), self.ORIGIN, "/health/live"
        )
        self.assertFalse(result["success"])

    def test_timeout(self):
        result = health_check.check_path(
            _make_opener(timeout_error=True), self.ORIGIN, "/health/live"
        )
        self.assertFalse(result["success"])

    def test_oversized_body(self):
        big_body = json.dumps({"data": {"status": "alive"}, "padding": "x" * (20 * 1024)}).encode()
        result = health_check.check_path(
            _make_opener([_FakeResponse(big_body)]), self.ORIGIN, "/health/live"
        )
        self.assertFalse(result["success"])

    def test_redirect_rejected(self):
        response = _FakeResponse(b'{"data":{"status":"alive"}}', status=200, url="https://elsewhere.example.com/health/live")
        result = health_check.check_path(
            _make_opener([response]), self.ORIGIN, "/health/live"
        )
        self.assertFalse(result["success"])


class TestCheck(unittest.TestCase):
    def test_both_success(self):
        responses = [
            _FakeResponse(json.dumps({"data": {"status": "alive"}}).encode()),
            _FakeResponse(json.dumps({"data": {"status": "ready"}}).encode()),
        ]
        result = health_check.check(origin="https://example.com", opener=_make_opener(responses))
        self.assertTrue(result["success"])
        self.assertTrue(result["live"]["success"])
        self.assertTrue(result["readiness"]["success"])


if __name__ == "__main__":
    unittest.main()
