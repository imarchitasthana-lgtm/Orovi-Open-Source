"""Integration tests for device-register platform validation.

Regression pin: an invalid ``platform`` must fail with a clean 422
(Body/FieldValidationError) *before* reaching the DB CHECK constraint —
previously an arbitrary string passed pydantic and blew up as a 500
``internal_error`` from ``ck_devices_platform``.
"""

from __future__ import annotations


def test_device_register_invalid_platform_is_422(client) -> None:
    # Family-specific device classes are no longer accepted.
    response = client.post(
        "/api/v1/auth/device-register",
        json={"platform": "parent_web", "name": "bad-platform"},
    )
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"


def test_device_register_valid_platform_passes_body_validation(client) -> None:
    # A valid enum member clears body validation and reaches auth,
    # which 401s without a Supabase JWT — proving the platform is now
    # gatekept before the DB layer.
    response = client.post(
        "/api/v1/auth/device-register",
        json={"platform": "web", "name": "ok-platform"},
    )
    assert response.status_code == 401


def test_device_register_rejects_garbage_platform(client) -> None:
    response = client.post(
        "/api/v1/auth/device-register",
        json={"platform": "'; DROP TABLE devices; --", "name": "injection"},
    )
    assert response.status_code == 422
