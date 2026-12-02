"""Integration tests for onboarding API endpoints."""

from __future__ import annotations

import uuid
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi.testclient import TestClient


def test_initialize_onboarding_returns_flow_config(client: TestClient, auth_headers: dict):
    """Test POST /api/v1/onboarding/initialize returns flow configuration."""
    response = client.post(
        "/api/v1/onboarding/initialize",
        json={"signals": {"self_reported_adhd": True}},
        headers=auth_headers,
    )
    assert response.status_code == 201
    data = response.json()
    assert "data" in data
    result = data["data"]
    assert result["initialized"] is True
    assert result["completed"] is False
    assert result["mode"] == "simplified"
    assert result["persona"] == "adhd"
    assert result["current_step_index"] == 0
    assert result["total_steps"] == 2
    assert result["current_step"]["id"] == "capture_task"
    assert result["flow_config"]["voice_input_enabled"] is True
    assert result["flow_config"]["auto_advance_on_skip"] is True


def test_initialize_onboarding_minimal_mode_for_time_poor(client: TestClient, auth_headers: dict):
    """Test time-poor persona gets MINIMAL mode (1 step)."""
    response = client.post(
        "/api/v1/onboarding/initialize",
        json={"signals": {"works_50h_plus": True, "caregiver": True}},
        headers=auth_headers,
    )
    assert response.status_code == 201
    data = response.json()
    result = data["data"]
    assert result["mode"] == "minimal"
    assert result["total_steps"] == 1
    assert result["flow_config"]["show_progress"] is False
    assert result["flow_config"]["total_estimated_seconds"] <= 30


def test_initialize_onboarding_guided_mode_for_low_tech(client: TestClient, auth_headers: dict):
    """Test low tech comfort persona gets GUIDED mode."""
    response = client.post(
        "/api/v1/onboarding/initialize",
        json={"signals": {"age_55_plus": True, "low_digital_literacy": True}},
        headers=auth_headers,
    )
    assert response.status_code == 201
    data = response.json()
    result = data["data"]
    assert result["mode"] == "guided"
    assert result["flow_config"]["larger_text"] is True
    assert result["flow_config"]["simplified_language"] is True
    assert result["flow_config"]["guided_tooltips"] is True
    assert result["flow_config"]["auto_advance_on_skip"] is False


def test_get_onboarding_flow(client: TestClient, auth_headers: dict):
    """Test GET /api/v1/onboarding/flow returns current flow state."""
    # First initialize
    client.post("/api/v1/onboarding/initialize", json={}, headers=auth_headers)
    # Then get flow
    response = client.get("/api/v1/onboarding/flow", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    result = data["data"]
    assert result["initialized"] is True
    assert result["mode"] == "standard"
    assert result["current_step_index"] == 0


def test_complete_capture_task_step(client: TestClient, auth_headers: dict):
    """Test POST /api/v1/onboarding/step/complete for capture_task."""
    client.post("/api/v1/onboarding/initialize", json={}, headers=auth_headers)

    response = client.post(
        "/api/v1/onboarding/step/complete",
        json={"step_id": "capture_task", "data": {"title": "My first task"}},
        headers=auth_headers,
    )
    assert response.status_code == 200
    data = response.json()
    result = data["data"]
    assert result["current_step_index"] == 1
    assert result["collected_data"]["first_task_title"] == "My first task"


def test_skip_capture_task_step(client: TestClient, auth_headers: dict):
    """Test POST /api/v1/onboarding/step/skip for capture_task."""
    client.post("/api/v1/onboarding/initialize", json={}, headers=auth_headers)

    response = client.post(
        "/api/v1/onboarding/step/skip",
        json={"step_id": "capture_task"},
        headers=auth_headers,
    )
    assert response.status_code == 200
    data = response.json()
    result = data["data"]
    assert result["current_step_index"] == 1
    assert result["collected_data"]["first_task_title"] is None


def test_complete_onboarding_returns_today_view(client: TestClient, auth_headers: dict):
    """Test POST /api/v1/onboarding/complete returns Today view with first task."""
    client.post("/api/v1/onboarding/initialize", json={}, headers=auth_headers)
    client.post(
        "/api/v1/onboarding/step/complete",
        json={"step_id": "capture_task", "data": {"title": "Test task"}},
        headers=auth_headers,
    )

    with patch("orovi.application.services.briefing_service.BriefingService") as mock_briefing:
        mock_briefing.return_value.get_briefing = AsyncMock(
            return_value=MagicMock(
                calendar_events_real=[],
                open_tasks_real=[],
                health_state={"note": "good"},
            )
        )
        with patch("orovi.application.journal.journal_service.JournalService") as mock_journal:
            mock_journal.return_value.get_or_create_today = AsyncMock(
                return_value={
                    "id": str(uuid.uuid4()),
                    "content": "",
                    "entry_date": "2026-01-01",
                }
            )

            response = client.post("/api/v1/onboarding/complete", headers=auth_headers)

    assert response.status_code == 200
    data = response.json()
    result = data["data"]
    assert result["onboarding_complete"] is True
    assert result["first_task"] is not None
    assert result["first_task"]["title"] == "Test task"
    assert result["task_count"] == 1


def test_complete_onboarding_minimal_mode_skips_to_done(client: TestClient, auth_headers: dict):
    """Test MINIMAL mode completes after 1 step."""
    client.post(
        "/api/v1/onboarding/initialize",
        json={"signals": {"works_50h_plus": True}},
        headers=auth_headers,
    )

    with patch("orovi.application.services.briefing_service.BriefingService") as mock_briefing:
        mock_briefing.return_value.get_briefing = AsyncMock(
            return_value=MagicMock(
                calendar_events_real=[],
                open_tasks_real=[],
                health_state={"note": "good"},
            )
        )
        with patch("orovi.application.journal.journal_service.JournalService") as mock_journal:
            mock_journal.return_value.get_or_create_today = AsyncMock(
                return_value={
                    "id": str(uuid.uuid4()),
                    "content": "",
                    "entry_date": "2026-01-01",
                }
            )

            response = client.post("/api/v1/onboarding/complete", headers=auth_headers)

    assert response.status_code == 200
    data = response.json()
    result = data["data"]
    assert result["onboarding_complete"] is True


def test_personas_endpoint(client: TestClient):
    """Test GET /api/v1/onboarding/personas returns all personas."""
    response = client.get("/api/v1/onboarding/personas")
    assert response.status_code == 200
    data = response.json()
    personas = data["data"]["personas"]
    assert len(personas) == 6
    persona_ids = {p["id"] for p in personas}
    assert persona_ids == {
        "default",
        "low_tech_comfort",
        "adhd",
        "time_poor",
        "high_neuroticism",
        "caregiver",
    }
    # Check each persona has required fields
    for p in personas:
        assert "name" in p
        assert "description" in p
        assert "recommended_mode" in p
        assert "key_features" in p


def test_explicit_mode_override(client: TestClient, auth_headers: dict):
    """Test explicit mode parameter overrides persona detection."""
    response = client.post(
        "/api/v1/onboarding/initialize",
        json={"mode": "minimal", "signals": {"self_reported_adhd": True}},
        headers=auth_headers,
    )
    assert response.status_code == 201
    data = response.json()
    result = data["data"]
    # Explicit mode should override ADHD's simplified recommendation
    assert result["mode"] == "minimal"
    assert result["total_steps"] == 1


def test_complete_step_invalid_step_id(client: TestClient, auth_headers: dict):
    """Test completing invalid step returns 400."""
    client.post("/api/v1/onboarding/initialize", json={}, headers=auth_headers)

    response = client.post(
        "/api/v1/onboarding/step/complete",
        json={"step_id": "invalid_step", "data": {}},
        headers=auth_headers,
    )
    assert response.status_code == 400
    data = response.json()
    assert "error" in data
    assert data["error"]["code"] == "invalid_step"


def test_skip_non_skippable_step(client: TestClient, auth_headers: dict):
    """Test skipping non-skippable step returns 400."""
    # In GUIDED mode, auto_advance_on_skip is False but all steps are still skippable
    # This tests the validation
    client.post(
        "/api/v1/onboarding/initialize",
        json={"signals": {"age_55_plus": True}},
        headers=auth_headers,
    )

    response = client.post(
        "/api/v1/onboarding/step/skip",
        json={"step_id": "nonexistent"},
        headers=auth_headers,
    )
    assert response.status_code == 400
    data = response.json()
    assert "error" in data
    assert data["error"]["code"] == "invalid_skip"


def test_complete_onboarding_already_completed(client: TestClient, auth_headers: dict):
    """Test completing onboarding twice returns 400."""
    client.post("/api/v1/onboarding/initialize", json={}, headers=auth_headers)
    client.post(
        "/api/v1/onboarding/step/complete",
        json={"step_id": "capture_task", "data": {"title": "Task"}},
        headers=auth_headers,
    )

    with patch("orovi.application.services.briefing_service.BriefingService") as mock_briefing:
        mock_briefing.return_value.get_briefing = AsyncMock(
            return_value=MagicMock(
                calendar_events_real=[],
                open_tasks_real=[],
                health_state={"note": "good"},
            )
        )
        with patch("orovi.application.journal.journal_service.JournalService") as mock_journal:
            mock_journal.return_value.get_or_create_today = AsyncMock(
                return_value={
                    "id": str(uuid.uuid4()),
                    "content": "",
                    "entry_date": "2026-01-01",
                }
            )

            # First completion
            response1 = client.post("/api/v1/onboarding/complete", headers=auth_headers)
            assert response1.status_code == 200

            # Second completion should fail
            response2 = client.post("/api/v1/onboarding/complete", headers=auth_headers)
            assert response2.status_code == 400
            data = response2.json()
            assert "error" in data
            assert data["error"]["code"] == "onboarding_error"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
