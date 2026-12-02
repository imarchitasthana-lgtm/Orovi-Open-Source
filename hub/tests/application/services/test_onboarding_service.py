"""Tests for adaptive onboarding service — covering high-churn personas."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from orovi.application.services.onboarding_service import (
    FLOW_DEFINITIONS,
    NEXT_STEP_OPTIONS,
    OnboardingMode,
    OnboardingPersona,
    OnboardingService,
)


class TestPersonaDetection:
    """Test persona detection from signals."""

    @pytest.fixture
    def service(self):
        store = MagicMock()
        return OnboardingService(store)

    def test_default_persona_no_signals(self, service):
        """No signals should return DEFAULT persona."""
        persona = service.detect_persona({})
        assert persona == OnboardingPersona.DEFAULT

    def test_low_tech_comfort_detected(self, service):
        """Age 55+ and low digital literacy should detect LOW_TECH_COMFORT."""
        persona = service.detect_persona(
            {
                "age_55_plus": True,
                "low_digital_literacy": True,
            }
        )
        assert persona == OnboardingPersona.LOW_TECH_COMFORT

    def test_adhd_detected(self, service):
        """Self-reported ADHD and high distractibility should detect ADHD."""
        persona = service.detect_persona(
            {
                "self_reported_adhd": True,
                "high_distractibility": True,
            }
        )
        assert persona == OnboardingPersona.ADHD

    def test_time_poor_detected(self, service):
        """Caregiver with 50h+ work should detect TIME_POOR."""
        persona = service.detect_persona(
            {
                "works_50h_plus": True,
                "caregiver": True,
            }
        )
        assert persona == OnboardingPersona.TIME_POOR

    def test_high_neuroticism_detected(self, service):
        """Anxiety prone and perfectionist should detect HIGH_NEUROTICISM."""
        persona = service.detect_persona(
            {
                "anxiety_prone": True,
                "perfectionist": True,
            }
        )
        assert persona == OnboardingPersona.HIGH_NEUROTICISM

    def test_caregiver_detected(self, service):
        """Primary caregiver should detect CAREGIVER."""
        persona = service.detect_persona(
            {
                "primary_caregiver": True,
                "eldercare": True,
            }
        )
        assert persona == OnboardingPersona.CAREGIVER

    def test_highest_scoring_persona_wins(self, service):
        """When multiple personas match, highest score wins."""
        # ADHD has 2 signals, TIME_POOR has 1
        persona = service.detect_persona(
            {
                "self_reported_adhd": True,
                "high_distractibility": True,
                "works_50h_plus": True,
            }
        )
        assert persona == OnboardingPersona.ADHD


class TestModeSelection:
    """Test onboarding mode selection per persona."""

    @pytest.fixture
    def service(self):
        store = MagicMock()
        return OnboardingService(store)

    def test_default_gets_standard_mode(self, service):
        mode = service.select_mode(OnboardingPersona.DEFAULT)
        assert mode == OnboardingMode.STANDARD

    def test_low_tech_comfort_gets_guided_mode(self, service):
        mode = service.select_mode(OnboardingPersona.LOW_TECH_COMFORT)
        assert mode == OnboardingMode.GUIDED

    def test_adhd_gets_simplified_mode(self, service):
        mode = service.select_mode(OnboardingPersona.ADHD)
        assert mode == OnboardingMode.SIMPLIFIED

    def test_time_poor_gets_minimal_mode(self, service):
        mode = service.select_mode(OnboardingPersona.TIME_POOR)
        assert mode == OnboardingMode.MINIMAL

    def test_high_neuroticism_gets_guided_mode(self, service):
        mode = service.select_mode(OnboardingPersona.HIGH_NEUROTICISM)
        assert mode == OnboardingMode.GUIDED

    def test_caregiver_gets_simplified_mode(self, service):
        mode = service.select_mode(OnboardingPersona.CAREGIVER)
        assert mode == OnboardingMode.SIMPLIFIED

    def test_explicit_mode_override(self, service):
        """Explicit mode should override persona recommendation."""
        mode = service.select_mode(OnboardingPersona.ADHD, explicit_mode=OnboardingMode.GUIDED)
        assert mode == OnboardingMode.GUIDED


class TestFlowDefinitions:
    """Test flow definitions match requirements."""

    def test_standard_flow_has_3_steps(self):
        flow = FLOW_DEFINITIONS[OnboardingMode.STANDARD]
        assert len(flow.steps) == 3
        step_ids = [s.id for s in flow.steps]
        assert step_ids == ["capture_task", "pick_next_step", "write_reflection"]

    def test_simplified_flow_has_2_steps(self):
        flow = FLOW_DEFINITIONS[OnboardingMode.SIMPLIFIED]
        assert len(flow.steps) == 2
        step_ids = [s.id for s in flow.steps]
        assert step_ids == ["capture_task", "pick_next_step"]

    def test_minimal_flow_has_1_step(self):
        flow = FLOW_DEFINITIONS[OnboardingMode.MINIMAL]
        assert len(flow.steps) == 1
        assert flow.steps[0].id == "capture_task"

    def test_guided_flow_has_3_steps_with_extras(self):
        flow = FLOW_DEFINITIONS[OnboardingMode.GUIDED]
        assert len(flow.steps) == 3
        assert flow.larger_text is True
        assert flow.simplified_language is True
        assert flow.guided_tooltips is True

    def test_all_steps_skippable(self):
        """All steps in all flows should be skippable per requirements."""
        for mode, flow in FLOW_DEFINITIONS.items():
            for step in flow.steps:
                assert step.skippable, f"Step {step.id} in {mode} should be skippable"

    def test_adhd_mode_enables_voice_input(self):
        flow = FLOW_DEFINITIONS[OnboardingMode.SIMPLIFIED]
        assert flow.voice_input_enabled is True

    def test_time_poor_mode_is_fast(self):
        flow = FLOW_DEFINITIONS[OnboardingMode.MINIMAL]
        assert flow.total_estimated_seconds <= 30  # Under 30 seconds
        assert flow.show_progress is False  # No progress bar pressure

    def test_low_tech_mode_has_accessibility_features(self):
        flow = FLOW_DEFINITIONS[OnboardingMode.GUIDED]
        assert flow.larger_text is True
        assert flow.simplified_language is True
        assert flow.guided_tooltips is True


class TestNextStepOptions:
    """Test next step picker options per persona."""

    def test_default_has_four_options(self):
        options = NEXT_STEP_OPTIONS[OnboardingPersona.DEFAULT]
        assert len(options) == 4
        ids = [o["id"] for o in options]
        assert "skip" in ids

    def test_adhd_has_focus_and_voice(self):
        options = NEXT_STEP_OPTIONS[OnboardingPersona.ADHD]
        ids = [o["id"] for o in options]
        assert "focus_session" in ids
        assert "voice_capture" in ids
        assert "skip" in ids

    def test_time_poor_has_quick_options(self):
        options = NEXT_STEP_OPTIONS[OnboardingPersona.TIME_POOR]
        ids = [o["id"] for o in options]
        assert "focus_session" in ids
        assert "plan_day" in ids
        assert "skip" in ids
        # Check for 15-minute option
        focus_option = next(o for o in options if o["id"] == "focus_session")
        assert "15" in focus_option["label"]

    def test_low_tech_has_guided_tour(self):
        options = NEXT_STEP_OPTIONS[OnboardingPersona.LOW_TECH_COMFORT]
        ids = [o["id"] for o in options]
        assert "guided_tour" in ids

    def test_high_neuroticism_has_gentle_options(self):
        options = NEXT_STEP_OPTIONS[OnboardingPersona.HIGH_NEUROTICISM]
        ids = [o["id"] for o in options]
        assert "guided_tour" in ids
        assert "plan_day" in ids
        # Check for gentle language
        plan_option = next(o for o in options if o["id"] == "plan_day")
        assert (
            "pressure" in plan_option["description"].lower()
            or "gentle" in plan_option["description"].lower()
        )

    def test_caregiver_has_flexible_options(self):
        options = NEXT_STEP_OPTIONS[OnboardingPersona.CAREGIVER]
        ids = [o["id"] for o in options]
        assert "focus_session" in ids
        assert "plan_day" in ids
        # Check for interruption-tolerant language
        focus_option = next(o for o in options if o["id"] == "focus_session")
        assert (
            "pause" in focus_option["description"].lower()
            or "interruption" in focus_option["description"].lower()
        )


class TestOnboardingServiceIntegration:
    """Integration-style tests with mocked store."""

    @pytest.fixture
    def mock_store(self):
        store = MagicMock()
        # Mock profile lookup
        profile = {"id": uuid.uuid4(), "household_id": uuid.uuid4()}
        store.get = AsyncMock(return_value=profile)

        # Track inserted user_settings
        user_settings_storage = {}
        sync_version_counter = {"value": 1}

        # Mock insert to return row with settings field for user_settings table
        async def mock_insert(table, data):
            if table == "user_settings":
                row = {
                    "id": uuid.uuid4(),
                    **data,
                    "settings": data.get("settings", {}),
                    "sync_version": sync_version_counter["value"],
                }
                sync_version_counter["value"] += 1
                user_settings_storage[data["profile_id"]] = row
                return row
            return {"id": uuid.uuid4(), **data, "sync_version": 1}

        store.insert = AsyncMock(side_effect=mock_insert)

        # Mock update to return updated row with incremented sync_version
        async def mock_update(table, row_id, data, where=None):
            if table == "user_settings":
                for pid, row in user_settings_storage.items():
                    if str(row["id"]) == str(row_id):
                        row = {**row, **data, "sync_version": sync_version_counter["value"]}
                        sync_version_counter["value"] += 1
                        user_settings_storage[pid] = row
                        return row
            return {"id": row_id, **data, "sync_version": sync_version_counter["value"]}

        store.update = AsyncMock(side_effect=mock_update)

        # Mock list to return stored user_settings
        async def mock_list(table, filters=None):
            if table == "user_settings" and filters and "profile_id" in filters:
                profile_id = filters["profile_id"]
                if profile_id in user_settings_storage:
                    return [user_settings_storage[profile_id]]
                return []
            return []

        store.list = AsyncMock(side_effect=mock_list)

        return store

    @pytest.fixture
    def service(self, mock_store):
        return OnboardingService(mock_store)

    @pytest.mark.asyncio
    async def test_initialize_onboarding_creates_state(self, service):
        profile_id = uuid.uuid4()
        state = await service.initialize_onboarding(
            profile_id, signals={"self_reported_adhd": True}
        )

        assert state.profile_id == profile_id
        assert state.persona == OnboardingPersona.ADHD
        assert state.mode == OnboardingMode.SIMPLIFIED
        assert state.completed is False
        assert state.current_step == 0
        assert state.first_task_title is None

    @pytest.mark.asyncio
    async def test_complete_capture_task_creates_task(self, service):
        profile_id = uuid.uuid4()
        await service.initialize_onboarding(profile_id)

        # Mock task creation
        service._tasks.create_task = AsyncMock(
            return_value={"id": uuid.uuid4(), "title": "Test task"}
        )

        state = await service.complete_step(
            profile_id,
            "capture_task",
            {"title": "Test task"},
        )

        assert state.first_task_title == "Test task"
        assert state.current_step == 1
        service._tasks.create_task.assert_called_once()

    @pytest.mark.asyncio
    async def test_skip_step_advances(self, service):
        profile_id = uuid.uuid4()
        await service.initialize_onboarding(
            profile_id, signals={"works_50h_plus": True}
        )  # MINIMAL mode = 1 step

        # In MINIMAL mode, skipping the only step should complete onboarding
        state = await service.skip_step(profile_id, "capture_task")
        assert state.completed is True
        assert state.current_step == 1

    @pytest.mark.asyncio
    async def test_complete_onboarding_returns_today_view(self, service):
        profile_id = uuid.uuid4()
        await service.initialize_onboarding(profile_id)
        await service.complete_step(profile_id, "capture_task", {"title": "My task"})

        # Mock the today view dependencies
        service._tasks.list_tasks = AsyncMock(
            return_value=[{"id": uuid.uuid4(), "title": "My task", "status": "pending"}]
        )
        service._store.get = AsyncMock(return_value={"household_id": uuid.uuid4()})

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
                        "id": uuid.uuid4(),
                        "content": "",
                        "entry_date": datetime.now(UTC).date(),
                    }
                )

                today_view = await service.complete_onboarding(profile_id)

        assert today_view["onboarding_complete"] is True
        assert today_view["task_count"] == 1
        assert today_view["first_task"] is not None
        assert today_view["first_task"]["title"] == "My task"


class TestHighChurnPersonaFlows:
    """Test complete flows for high-churn personas from the simulation data."""

    @pytest.fixture
    def mock_store(self):
        store = MagicMock()
        profile = {"id": uuid.uuid4(), "household_id": uuid.uuid4()}
        store.get = AsyncMock(return_value=profile)

        # Track inserted user_settings
        user_settings_storage = {}
        sync_version_counter = {"value": 1}

        # Mock insert to return row with settings field for user_settings table
        async def mock_insert(table, data):
            if table == "user_settings":
                row = {
                    "id": uuid.uuid4(),
                    **data,
                    "settings": data.get("settings", {}),
                    "sync_version": sync_version_counter["value"],
                }
                sync_version_counter["value"] += 1
                user_settings_storage[data["profile_id"]] = row
                return row
            return {"id": uuid.uuid4(), **data, "sync_version": 1}

        store.insert = AsyncMock(side_effect=mock_insert)

        # Mock update to return updated row with incremented sync_version
        async def mock_update(table, row_id, data, where=None):
            if table == "user_settings":
                for pid, row in user_settings_storage.items():
                    if str(row["id"]) == str(row_id):
                        row = {**row, **data, "sync_version": sync_version_counter["value"]}
                        sync_version_counter["value"] += 1
                        user_settings_storage[pid] = row
                        return row
            return {"id": row_id, **data, "sync_version": sync_version_counter["value"]}

        store.update = AsyncMock(side_effect=mock_update)

        # Mock list to return stored user_settings
        async def mock_list(table, filters=None):
            if table == "user_settings" and filters and "profile_id" in filters:
                profile_id = filters["profile_id"]
                if profile_id in user_settings_storage:
                    return [user_settings_storage[profile_id]]
                return []
            return []

        store.list = AsyncMock(side_effect=mock_list)

        return store

    @pytest.mark.asyncio
    async def test_adhd_persona_13_9_percent_retention_flow(self, mock_store):
        """ADHD persona: 13.9% retention -> needs SIMPLIFIED mode with voice, auto-advance."""
        service = OnboardingService(mock_store)
        profile_id = uuid.uuid4()

        # Initialize with ADHD signals
        state = await service.initialize_onboarding(
            profile_id,
            signals={
                "self_reported_adhd": True,
                "high_distractibility": True,
            },
        )

        assert state.mode == OnboardingMode.SIMPLIFIED
        flow = service.get_flow(state.mode)

        # Should have only 2 steps
        assert len(flow.steps) == 2
        # Voice input enabled
        assert flow.voice_input_enabled is True
        # Auto-advance on skip
        assert flow.auto_advance_on_skip is True
        # Total time ~35 seconds
        assert flow.total_estimated_seconds <= 40

        # Next step options should include voice capture
        options = service.get_next_step_options(state.persona)
        option_ids = [o["id"] for o in options]
        assert "voice_capture" in option_ids
        assert "skip" in option_ids

    @pytest.mark.asyncio
    async def test_low_tech_comfort_20_7_percent_retention_flow(self, mock_store):
        """Low tech comfort: 20.7% retention -> needs GUIDED mode with larger text, simple language."""  # noqa: E501
        service = OnboardingService(mock_store)
        profile_id = uuid.uuid4()

        state = await service.initialize_onboarding(
            profile_id,
            signals={
                "age_55_plus": True,
                "low_digital_literacy": True,
            },
        )

        assert state.mode == OnboardingMode.GUIDED
        flow = service.get_flow(state.mode)

        # Should have 3 steps with guidance
        assert len(flow.steps) == 3
        assert flow.larger_text is True
        assert flow.simplified_language is True
        assert flow.guided_tooltips is True
        # No auto-advance (user needs time to read)
        assert flow.auto_advance_on_skip is False

        # Next step options should include guided tour
        options = service.get_next_step_options(state.persona)
        option_ids = [o["id"] for o in options]
        assert "guided_tour" in option_ids

    @pytest.mark.asyncio
    async def test_time_poor_27_8_percent_retention_flow(self, mock_store):
        """Time poor: 27.8% retention -> needs MINIMAL mode, under 30 seconds."""
        service = OnboardingService(mock_store)
        profile_id = uuid.uuid4()

        state = await service.initialize_onboarding(
            profile_id,
            signals={
                "works_50h_plus": True,
                "caregiver": True,
            },
        )

        assert state.mode == OnboardingMode.MINIMAL
        flow = service.get_flow(state.mode)

        # Only 1 step
        assert len(flow.steps) == 1
        assert flow.total_estimated_seconds <= 30
        assert flow.show_progress is False  # No progress pressure
        assert flow.voice_input_enabled is True
        assert flow.larger_text is True
        assert flow.simplified_language is True

        # Quick options
        options = service.get_next_step_options(state.persona)
        option_ids = [o["id"] for o in options]
        assert "skip" in option_ids

    @pytest.mark.asyncio
    async def test_high_neuroticism_33_3_percent_retention_flow(self, mock_store):
        """High neuroticism: 33.3% retention -> needs GUIDED mode with reassurance."""
        service = OnboardingService(mock_store)
        profile_id = uuid.uuid4()

        state = await service.initialize_onboarding(
            profile_id,
            signals={
                "anxiety_prone": True,
                "perfectionist": True,
            },
        )

        assert state.mode == OnboardingMode.GUIDED
        flow = service.get_flow(state.mode)

        assert flow.larger_text is True
        assert flow.simplified_language is True
        assert flow.guided_tooltips is True
        assert flow.auto_advance_on_skip is False  # No pressure

        # Gentle options
        options = service.get_next_step_options(state.persona)
        plan_option = next(o for o in options if o["id"] == "plan_day")
        assert (
            "pressure" in plan_option["description"].lower()
            or "gentle" in plan_option["description"].lower()
        )

    @pytest.mark.asyncio
    async def test_caregiver_26_percent_retention_flow(self, mock_store):
        """Caregiver: 26% retention -> needs SIMPLIFIED with interruption tolerance."""
        service = OnboardingService(mock_store)
        profile_id = uuid.uuid4()

        state = await service.initialize_onboarding(
            profile_id,
            signals={
                "primary_caregiver": True,
                "eldercare": True,
            },
        )

        assert state.mode == OnboardingMode.SIMPLIFIED
        flow = service.get_flow(state.mode)

        assert len(flow.steps) == 2
        assert flow.voice_input_enabled is True

        # Interruption-tolerant options
        options = service.get_next_step_options(state.persona)
        focus_option = next(o for o in options if o["id"] == "focus_session")
        assert (
            "pause" in focus_option["description"].lower()
            or "interruption" in focus_option["description"].lower()
        )

    @pytest.mark.asyncio
    async def test_parent_31_percent_retention_flow(self, mock_store):
        """Parent: 31% retention -> similar to time poor/caregiver."""
        service = OnboardingService(mock_store)
        profile_id = uuid.uuid4()

        state = await service.initialize_onboarding(
            profile_id,
            signals={
                "parent_young_children": True,
            },
        )

        # Parent with young children -> TIME_POOR -> MINIMAL
        assert state.mode == OnboardingMode.MINIMAL
        flow = service.get_flow(state.mode)
        assert len(flow.steps) == 1
        assert flow.total_estimated_seconds <= 30


class TestImmediateValue:
    """Test that onboarding provides immediate value (Today view with first task)."""

    @pytest.fixture
    def mock_store(self):
        store = MagicMock()
        profile = {"id": uuid.uuid4(), "household_id": uuid.uuid4()}
        store.get = AsyncMock(return_value=profile)

        # Track inserted user_settings
        user_settings_storage = {}
        sync_version_counter = {"value": 1}

        # Mock insert to return row with settings field for user_settings table
        async def mock_insert(table, data):
            if table == "user_settings":
                row = {
                    "id": uuid.uuid4(),
                    **data,
                    "settings": data.get("settings", {}),
                    "sync_version": sync_version_counter["value"],
                }
                sync_version_counter["value"] += 1
                user_settings_storage[data["profile_id"]] = row
                return row
            return {"id": uuid.uuid4(), **data, "sync_version": 1}

        store.insert = AsyncMock(side_effect=mock_insert)

        # Mock update to return updated row with incremented sync_version
        async def mock_update(table, row_id, data, where=None):
            if table == "user_settings":
                for pid, row in user_settings_storage.items():
                    if str(row["id"]) == str(row_id):
                        row = {**row, **data, "sync_version": sync_version_counter["value"]}
                        sync_version_counter["value"] += 1
                        user_settings_storage[pid] = row
                        return row
            return {"id": row_id, **data, "sync_version": sync_version_counter["value"]}

        store.update = AsyncMock(side_effect=mock_update)

        # Mock list to return stored user_settings
        async def mock_list(table, filters=None):
            if table == "user_settings" and filters and "profile_id" in filters:
                profile_id = filters["profile_id"]
                if profile_id in user_settings_storage:
                    return [user_settings_storage[profile_id]]
                return []
            if table == "tasks":
                return []
            return []

        store.list = AsyncMock(side_effect=mock_list)

        return store

    @pytest.mark.asyncio
    async def test_first_task_appears_in_today_view(self, mock_store):
        """After onboarding, Today view should show the first task."""
        service = OnboardingService(mock_store)
        profile_id = uuid.uuid4()

        await service.initialize_onboarding(profile_id)
        service._tasks.create_task = AsyncMock(
            return_value={"id": uuid.uuid4(), "title": "First task", "status": "pending"}
        )
        await service.complete_step(profile_id, "capture_task", {"title": "First task"})

        service._tasks.list_tasks = AsyncMock(
            return_value=[{"id": uuid.uuid4(), "title": "First task", "status": "pending"}]
        )
        service._store.get = AsyncMock(return_value={"household_id": uuid.uuid4()})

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
                        "id": uuid.uuid4(),
                        "content": "",
                        "entry_date": datetime.now(UTC).date(),
                    }
                )

                today_view = await service.complete_onboarding(profile_id)

        assert today_view["first_task"] is not None
        assert today_view["first_task"]["title"] == "First task"
        assert today_view["task_count"] == 1
        assert "Your first task is ready" in today_view["focus_message"]

    @pytest.mark.asyncio
    async def test_skip_task_still_shows_empty_today_view(self, mock_store):
        """Skipping task creation should still show Today view (just empty)."""
        service = OnboardingService(mock_store)
        profile_id = uuid.uuid4()

        await service.initialize_onboarding(profile_id)
        await service.skip_step(profile_id, "capture_task")

        service._tasks.list_tasks = AsyncMock(return_value=[])
        service._store.get = AsyncMock(return_value={"household_id": uuid.uuid4()})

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
                        "id": uuid.uuid4(),
                        "content": "",
                        "entry_date": datetime.now(UTC).date(),
                    }
                )

                today_view = await service.complete_onboarding(profile_id)

        assert today_view["onboarding_complete"] is True
        assert today_view["first_task"] is None
        assert today_view["task_count"] == 0


class TestProgressiveDisclosure:
    """Test that features are progressively disclosed, not shown all at once."""

    @pytest.fixture
    def mock_store(self):
        store = MagicMock()
        profile = {"id": uuid.uuid4(), "household_id": uuid.uuid4()}
        store.get = AsyncMock(return_value=profile)
        store.insert = AsyncMock(return_value={"id": uuid.uuid4()})
        store.list = AsyncMock(return_value=[])
        return store

    def test_standard_mode_only_shows_3_steps(self, mock_store):
        service = OnboardingService(mock_store)
        flow = service.get_flow(OnboardingMode.STANDARD)
        assert len(flow.steps) == 3
        # No import, no challenge, no trust steps

    def test_minimal_mode_only_shows_1_step(self, mock_store):
        service = OnboardingService(mock_store)
        flow = service.get_flow(OnboardingMode.MINIMAL)
        assert len(flow.steps) == 1
        # Only capture_task

    def test_no_advanced_features_in_initial_flow(self, mock_store):
        """Initial flow should not mention: goals, habits, calendar sync, AI chat, etc."""
        service = OnboardingService(mock_store)
        for mode in OnboardingMode:
            flow = service.get_flow(mode)
            for step in flow.steps:
                # Step titles/descriptions should not contain advanced feature names
                advanced_keywords = [
                    "goal",
                    "habit",
                    "calendar",
                    "sync",
                    "ai",
                    "import",
                    "integration",
                ]
                for keyword in advanced_keywords:
                    assert keyword not in step.title.lower(), (
                        f"Step {step.id} in {mode} mentions '{keyword}'"
                    )
                    assert keyword not in step.description.lower(), (
                        f"Step {step.id} in {mode} mentions '{keyword}'"
                    )


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
