"""Health-check CLI tool (standard library only).

Checks a fixed default origin with an explicit --origin override restricted to
HTTPS origins (or http://localhost for tests). Performs GET /health/live and
GET /health/readiness, expecting HTTP 200 and JSON with data.status alive/ready.

Outputs JSON only per path (status/latency_ms/success) plus overall success.
Exits 1 if any check fails.
"""

from __future__ import annotations

import argparse
import json
import socket
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Callable, Optional

DEFAULT_ORIGIN = "https://orovi-beta.vercel.app"
TIMEOUT_SECONDS = 10
MAX_READ_BYTES = 16 * 1024  # 16 KiB

# Every outgoing request carries exactly this User-Agent.
USER_AGENT = "health-check/1.0"


class HealthCheckError(Exception):
    """Raised when a health check fails."""


def validate_origin(origin: str) -> str:
    """Validate and normalize an origin URL.

    Only HTTPS origins are allowed, except http://localhost (or 127.0.0.1 or ::1)
    which is permitted for local tests. Returns the origin without a trailing slash.
    Uses urllib.parse.urlsplit for origin validation.
    """
    if not origin:
        raise HealthCheckError("origin is required")

    try:
        parts = urllib.parse.urlsplit(origin)
    except Exception:
        raise HealthCheckError("invalid origin URL")

    scheme = parts.scheme.lower()
    hostname = parts.hostname

    # Reject any embedded credentials or userinfo
    if parts.username is not None or parts.password is not None:
        raise HealthCheckError("unsafe origin: credentials not allowed")

    # Reject query, fragment, and non-root path
    if parts.query or parts.fragment or (parts.path and parts.path != "/"):
        raise HealthCheckError("unsafe origin: query, fragment, or path not allowed")

    # Validate scheme and hostname
    if scheme == "https":
        if not hostname:
            raise HealthCheckError("invalid HTTPS origin: missing hostname")
        # Normalize by removing default port if present
        if parts.port == 443:
            netloc = f"[{hostname}]" if ":" in hostname else hostname
        else:
            host = f"[{hostname}]" if ":" in hostname else hostname
            netloc = host if parts.port is None else f"{host}:{parts.port}"
        return f"https://{netloc}"

    elif scheme == "http":
        # Only allow exact localhost, 127.0.0.1, or ::1
        if hostname in ("localhost", "127.0.0.1", "::1"):
            # Normalize by removing default port if present
            if parts.port == 80:
                netloc = f"[{hostname}]" if ":" in hostname else hostname
            else:
                host = f"[{hostname}]" if ":" in hostname else hostname
                netloc = host if parts.port is None else f"{host}:{parts.port}"
            return f"http://{netloc}"
        else:
            raise HealthCheckError(
                "unsafe origin: only HTTPS origins are allowed (or http://localhost/127.0.0.1/::1 for tests)"
            )

    else:
        raise HealthCheckError(
            "unsafe origin: only HTTPS origins are allowed (or http://localhost/127.0.0.1/::1 for tests)"
        )


def _read_response(response: Any) -> bytes:
    """Read the response body, capped at MAX_READ_BYTES.

    Raises HealthCheckError if the body exceeds the cap.
    """
    chunks: list[bytes] = []
    total = 0
    while True:
        chunk = response.read(4096)
        if not chunk:
            break
        total += len(chunk)
        if total > MAX_READ_BYTES:
            raise HealthCheckError("response body exceeds 16 KiB cap")
        chunks.append(chunk)
    return b"".join(chunks)


def check_path(
    opener: Callable[..., Any],
    origin: str,
    path: str,
) -> dict[str, Any]:
    """Perform a single health-check path request.

    Returns a dict with keys: status, latency_ms, success, error (optional).
    """
    result: dict[str, Any] = {
        "status": None,
        "latency_ms": None,
        "success": False,
    }

    url = f"{origin}{path}"
    start = time.monotonic()
    response: Any = None
    error: Optional[str] = None
    try:
        request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        # Pass timeout=10 to opener
        response = opener(request, timeout=10)
        # Reject redirects: urllib follows redirects automatically, so detect
        # via the final response URL differing from the requested URL.
        try:
            response_url = response.geturl()  # type: ignore[attr-defined]
        except Exception:
            response_url = url
        if response_url and response_url != url:
            raise HealthCheckError("redirects are not allowed")

        status = response.status
        result["status"] = status
        if status != 200:
            raise HealthCheckError(f"unexpected HTTP status {status}")

        body = _read_response(response)
        try:
            payload = json.loads(body.decode("utf-8"))
        except (ValueError, UnicodeDecodeError) as exc:
            raise HealthCheckError("malformed JSON response") from exc

        if not isinstance(payload, dict):
            raise HealthCheckError("malformed JSON response: not an object")

        data = payload.get("data")
        if not isinstance(data, dict):
            raise HealthCheckError("malformed JSON response: missing data object")

        path_name = path.strip("/").split("/")[-1]  # "live" or "readiness"
        expected_status = "alive" if path_name == "live" else "ready"
        if data.get("status") != expected_status:
            raise HealthCheckError("unexpected health status")

        result["success"] = True
    except HealthCheckError as exc:
        error = str(exc)
    except urllib.error.HTTPError as exc:
        error = "HTTP error"
    except urllib.error.URLError as exc:
        # urllib wraps socket timeouts as URLError with a timeout reason.
        reason = getattr(exc, "reason", None)
        if isinstance(reason, socket.timeout):
            error = "request timed out"
        else:
            error = "network error"
    except socket.timeout as exc:
        error = "request timed out"
    except Exception as exc:  # noqa: BLE001 - any other failure is a check failure
        error = "check failed"
    finally:
        if response is not None:
            try:
                response.close()
            except Exception:  # noqa: BLE001 - best effort cleanup
                pass

    if error is not None:
        result["error"] = error
    elapsed = time.monotonic() - start
    result["latency_ms"] = round(elapsed * 1000, 2)
    return result


def check(
    origin: str = DEFAULT_ORIGIN,
    opener: Optional[Callable[..., Any]] = None,
) -> dict[str, Any]:
    """Run live and readiness health checks.

    Returns a dict with keys: live, readiness, success. ``opener`` is an
    optional callable used in place of urllib.request.urlopen for testing.
    Validates the origin before performing checks.
    """
    # Validate origin
    validated_origin = validate_origin(origin)

    if opener is None:
        # Default opener must redirect BEFORE following using HTTPRedirectHandler override
        class NoRedirectHandler(urllib.request.HTTPRedirectHandler):
            def redirect_request(self, req, fp, code, msg, headers, newurl):  # type: ignore[override]
                raise urllib.error.HTTPError(req.full_url, code, "redirects are not allowed", headers, None)

        opener = urllib.request.build_opener(NoRedirectHandler).open  # type: ignore[assignment]

    live = check_path(opener, validated_origin, "/health/live")
    readiness = check_path(opener, validated_origin, "/health/readiness")

    success = live.get("success", False) and readiness.get("success", False)
    return {
        "live": live,
        "readiness": readiness,
        "success": bool(success),
    }


def main(argv: Optional[list[str]] = None) -> int:
    """CLI entry point. Returns process exit code."""
    parser = argparse.ArgumentParser(
        description="Check /health/live and /health/readiness on an origin."
    )
    parser.add_argument(
        "--origin",
        default=DEFAULT_ORIGIN,
        help="Origin URL (HTTPS only; http://localhost allowed for tests)",
    )
    args = parser.parse_args(argv)

    try:
        origin = validate_origin(args.origin)
    except HealthCheckError as exc:
        print(json.dumps({"error": str(exc), "success": False}))
        return 1

    try:
        result = check(origin=origin)
    except HealthCheckError as exc:
        print(json.dumps({"error": str(exc), "success": False}))
        return 1

    print(json.dumps(result))
    return 0 if result["success"] else 1


if __name__ == "__main__":
    sys.exit(main())
