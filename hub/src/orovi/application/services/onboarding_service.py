"""Onboarding application service — simplified 3-step adaptive flow.

Reduces Day-0 churn by:
1. Simplifying to 3 steps max: Capture 1 task → Pick next step → Write 1 reflection
2. Progressive disclosure: Don't show all features at once
3. ADHD-friendly: Voice input option, auto-capture, skip buttons prominent
4. Low-tech mode: Larger text, simpler language, guided tooltips
5. Time-poor mode: "5-minute setup" track that only does the essentials
6. Immediate value: Show the "Today" view with their first task already in it
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import UTC, datetime
from enum import StrEnum
from typing import Any

from orovi.application.services.preference_service import PreferenceService
from orovi.application.services.task_service import TaskService
from orovi.infrastructure.storage.table_store import TableStore


class OnboardingPersona(StrEnum):
    """Detected user personas that adapt the onboarding flow."""

    DEFAULT = "default"
    LOW_TECH_COMFORT = "low_tech_comfort"
    ADHD = "adhd"
    TIME_POOR = "time_poor"
    HIGH_NEUROTICISM = "high_neuroticism"
    CAREGIVER = "caregiver"


class OnboardingMode(StrEnum):
    """Onboarding track modes based on persona."""

    STANDARD = "standard"  # 3 steps: task → next_step → reflection
    SIMPLIFIED = "simplified"  # 2 steps: task → done (skip reflection)
    MINIMAL = "minimal"  # 1 step: just capture task, auto-complete
    GUIDED = "guided"  # 3 steps with extra tooltips and guidance


@dataclass(frozen=True)
class OnboardingStep:
    """Single step in the onboarding flow."""

    id: str
    title: str
    description: str
    skippable: bool
    component: str  # Frontend component identifier
    estimated_seconds: int


@dataclass(frozen=True)
class OnboardingFlow:
    """Complete onboarding flow for a persona."""

    mode: OnboardingMode
    steps: tuple[OnboardingStep, ...]
    total_estimated_seconds: int
    show_progress: bool
    auto_advance_on_skip: bool
    voice_input_enabled: bool
    larger_text: bool
    simplified_language: bool
    guided_tooltips: bool


@dataclass(frozen=True)
class OnboardingState:
    """Current onboarding state for a user."""

    profile_id: uuid.UUID
    completed: bool
    current_step: int
    mode: OnboardingMode
    persona: OnboardingPersona
    first_task_title: str | None
    next_step_choice: str | None
    reflection: str | None
    started_at: datetime
    completed_at: datetime | None


# Persona detection heuristics (can be extended with ML later)
PERSONA_INDICATORS: dict[OnboardingPersona, dict[str, Any]] = {
    OnboardingPersona.LOW_TECH_COMFORT: {
        "indicators": ["age_55_plus", "low_digital_literacy", "prefers_phone_support"],
        "weight": 1.0,
    },
    OnboardingPersona.ADHD: {
        "indicators": ["self_reported_adhd", "high_distractibility", "prefers_voice"],
        "weight": 1.0,
    },
    OnboardingPersona.TIME_POOR: {
        "indicators": ["works_50h_plus", "caregiver", "parent_young_children", "shift_worker"],
        "weight": 1.0,
    },
    OnboardingPersona.HIGH_NEUROTICISM: {
        "indicators": ["anxiety_prone", "perfectionist", "fear_of_mistakes"],
        "weight": 1.0,
    },
    OnboardingPersona.CAREGIVER: {
        "indicators": ["primary_caregiver", "eldercare", "special_needs_child"],
        "weight": 1.0,
    },
}


# Flow definitions per mode
FLOW_DEFINITIONS: dict[OnboardingMode, OnboardingFlow] = {
    OnboardingMode.STANDARD: OnboardingFlow(
        mode=OnboardingMode.STANDARD,
        steps=(
            OnboardingStep(
                id="capture_task",
                title="What's one thing worth doing today?",
                description="Two words is enough. Orovi will surface it when it matters.",
                skippable=True,
                component="TaskCapture",
                estimated_seconds=30,
            ),
            OnboardingStep(
                id="pick_next_step",
                title="What happens next?",
                description="Pick one — Orovi handles the rest.",
                skippable=True,
                component="NextStepPicker",
                estimated_seconds=20,
            ),
            OnboardingStep(
                id="write_reflection",
                title="One quick reflection (optional)",
                description="How are you feeling about today? One sentence.",
                skippable=True,
                component="ReflectionCapture",
                estimated_seconds=30,
            ),
        ),
        total_estimated_seconds=80,
        show_progress=True,
        auto_advance_on_skip=True,
        voice_input_enabled=False,
        larger_text=False,
        simplified_language=False,
        guided_tooltips=False,
    ),
    OnboardingMode.SIMPLIFIED: OnboardingFlow(
        mode=OnboardingMode.SIMPLIFIED,
        steps=(
            OnboardingStep(
                id="capture_task",
                title="One priority for today?",
                description="Just type it. Two words is enough.",
                skippable=True,
                component="TaskCapture",
                estimated_seconds=20,
            ),
            OnboardingStep(
                id="pick_next_step",
                title="What's next?",
                description="Pick one. We'll handle the rest.",
                skippable=True,
                component="NextStepPicker",
                estimated_seconds=15,
            ),
        ),
        total_estimated_seconds=35,
        show_progress=True,
        auto_advance_on_skip=True,
        voice_input_enabled=True,
        larger_text=False,
        simplified_language=True,
        guided_tooltips=True,
    ),
    OnboardingMode.MINIMAL: OnboardingFlow(
        mode=OnboardingMode.MINIMAL,
        steps=(
            OnboardingStep(
                id="capture_task",
                title="One thing for today?",
                description="Two words. We'll put it on your dashboard.",
                skippable=True,
                component="TaskCapture",
                estimated_seconds=15,
            ),
        ),
        total_estimated_seconds=15,
        show_progress=False,
        auto_advance_on_skip=True,
        voice_input_enabled=True,
        larger_text=True,
        simplified_language=True,
        guided_tooltips=True,
    ),
    OnboardingMode.GUIDED: OnboardingFlow(
        mode=OnboardingMode.GUIDED,
        steps=(
            OnboardingStep(
                id="capture_task",
                title="What's one thing worth doing today?",
                description="Two words is enough. Orovi will surface it at the right moment — and quietly step aside the rest of the time.",  # noqa: E501
                skippable=True,
                component="TaskCapture",
                estimated_seconds=45,
            ),
            OnboardingStep(
                id="pick_next_step",
                title="What would help most right now?",
                description="Pick one. Orovi will set it up for you.",
                skippable=True,
                component="NextStepPicker",
                estimated_seconds=30,
            ),
            OnboardingStep(
                id="write_reflection",
                title="How's today feeling? (optional)",
                description="One sentence. This helps Orovi understand your rhythm.",
                skippable=True,
                component="ReflectionCapture",
                estimated_seconds=45,
            ),
        ),
        total_estimated_seconds=120,
        show_progress=True,
        auto_advance_on_skip=False,
        voice_input_enabled=False,
        larger_text=True,
        simplified_language=True,
        guided_tooltips=True,
    ),
}


# Next step options for the picker
NEXT_STEP_OPTIONS: dict[OnboardingPersona, list[dict[str, str]]] = {
    OnboardingPersona.DEFAULT: [
        {
            "id": "focus_session",
            "label": "Start a focus session",
            "description": "Protect 25 minutes for your task",
        },
        {
            "id": "journal",
            "label": "Write a journal entry",
            "description": "Reflect on today in 2 minutes",
        },
        {
            "id": "plan_day",
            "label": "Plan my day",
            "description": "Orovi builds a realistic schedule",
        },
        {
            "id": "skip",
            "label": "Just show me the dashboard",
            "description": "See your task on the Today view",
        },
    ],
    OnboardingPersona.ADHD: [
        {
            "id": "focus_session",
            "label": "Start focus now",
            "description": "25 min timer, zero distractions",
        },
        {
            "id": "voice_capture",
            "label": "Speak your thoughts",
            "description": "Voice-to-task, no typing",
        },
        {
            "id": "skip",
            "label": "Show me the dashboard",
            "description": "See your task immediately",
        },
    ],
    OnboardingPersona.TIME_POOR: [
        {
            "id": "focus_session",
            "label": "Quick focus (15 min)",
            "description": "Short burst, real progress",
        },
        {
            "id": "plan_day",
            "label": "Auto-plan my day",
            "description": "Orovi fits tasks around your calendar",
        },
        {"id": "skip", "label": "Dashboard only", "description": "Under 30 seconds"},
    ],
    OnboardingPersona.LOW_TECH_COMFORT: [
        {"id": "guided_tour", "label": "Show me around", "description": "Step-by-step guided tour"},
        {"id": "journal", "label": "Write a note", "description": "Simple journal, like paper"},
        {"id": "skip", "label": "Just my task", "description": "See the one thing I added"},
    ],
    OnboardingPersona.HIGH_NEUROTICISM: [
        {
            "id": "guided_tour",
            "label": "Show me how it works",
            "description": "See everything before deciding",
        },
        {
            "id": "plan_day",
            "label": "Plan my day gently",
            "description": "No pressure, just structure",
        },
        {"id": "journal", "label": "Write a quick note", "description": "Private, just for you"},
        {"id": "skip", "label": "Just my dashboard", "description": "Simple, nothing else"},
    ],
    OnboardingPersona.CAREGIVER: [
        {
            "id": "focus_session",
            "label": "Focus while they nap",
            "description": "Timer pauses for interruptions",
        },
        {
            "id": "plan_day",
            "label": "Plan around care schedule",
            "description": "Orovi works with your rhythms",
        },
        {
            "id": "journal",
            "label": "Quick reflection",
            "description": "2 minutes, completely private",
        },
        {"id": "skip", "label": "Dashboard only", "description": "Fastest path"},
    ],
}


class OnboardingService:
    """Service for managing adaptive onboarding flow."""

    def __init__(self, store: TableStore) -> None:
        self._store = store
        self._preferences = PreferenceService(store)
        self._tasks = TaskService(store)

    def detect_persona(self, signals: dict[str, Any]) -> OnboardingPersona:
        """Detect user persona from onboarding signals.

        Signals can come from:
        - Explicit user selection (persona quiz)
        - Behavioral signals (time to complete steps, skip patterns)
        - Demographic data (age, role)
        - Device/platform signals
        """
        scores: dict[OnboardingPersona, float] = {}

        for persona, config in PERSONA_INDICATORS.items():
            score = 0.0
            for indicator in config["indicators"]:
                if signals.get(indicator):
                    score += config["weight"]
            if score > 0:
                scores[persona] = score

        if not scores:
            return OnboardingPersona.DEFAULT

        # Return highest scoring persona
        return max(scores.items(), key=lambda x: x[1])[0]

    def select_mode(
        self, persona: OnboardingPersona, explicit_mode: OnboardingMode | None = None
    ) -> OnboardingMode:
        """Select onboarding mode based on persona."""
        if explicit_mode:
            return explicit_mode

        # Persona -> mode mapping
        persona_mode_map: dict[OnboardingPersona, OnboardingMode] = {
            OnboardingPersona.DEFAULT: OnboardingMode.STANDARD,
            OnboardingPersona.LOW_TECH_COMFORT: OnboardingMode.GUIDED,
            OnboardingPersona.ADHD: OnboardingMode.SIMPLIFIED,
            OnboardingPersona.TIME_POOR: OnboardingMode.MINIMAL,
            OnboardingPersona.HIGH_NEUROTICISM: OnboardingMode.GUIDED,
            OnboardingPersona.CAREGIVER: OnboardingMode.SIMPLIFIED,
        }
        return persona_mode_map.get(persona, OnboardingMode.STANDARD)

    def get_flow(self, mode: OnboardingMode) -> OnboardingFlow:
        """Get the onboarding flow for a mode."""
        return FLOW_DEFINITIONS[mode]

    def get_next_step_options(self, persona: OnboardingPersona) -> list[dict[str, str]]:
        """Get next step picker options for a persona."""
        return NEXT_STEP_OPTIONS.get(persona, NEXT_STEP_OPTIONS[OnboardingPersona.DEFAULT])

    async def initialize_onboarding(
        self,
        profile_id: uuid.UUID,
        signals: dict[str, Any] | None = None,
        explicit_mode: OnboardingMode | None = None,
    ) -> OnboardingState:
        """Initialize onboarding for a new user."""
        persona = self.detect_persona(signals or {})
        mode = self.select_mode(persona, explicit_mode)
        self.get_flow(mode)

        state = OnboardingState(
            profile_id=profile_id,
            completed=False,
            current_step=0,
            mode=mode,
            persona=persona,
            first_task_title=None,
            next_step_choice=None,
            reflection=None,
            started_at=datetime.now(UTC),
            completed_at=None,
        )

        # Store initial state in preferences
        await self._preferences.patch(
            profile_id,
            {
                "onboarding_state": {
                    "completed": False,
                    "current_step": 0,
                    "mode": mode.value,
                    "persona": persona.value,
                    "first_task_title": None,
                    "next_step_choice": None,
                    "reflection": None,
                    "started_at": state.started_at.isoformat(),
                    "completed_at": None,
                }
            },
        )

        return state

    async def get_onboarding_state(self, profile_id: uuid.UUID) -> OnboardingState | None:
        """Get current onboarding state."""
        prefs = await self._preferences.read(profile_id)
        onboarding_data = prefs.get("onboarding_state")
        if not onboarding_data or onboarding_data.get("completed"):
            return None

        return OnboardingState(
            profile_id=profile_id,
            completed=onboarding_data.get("completed", False),
            current_step=onboarding_data.get("current_step", 0),
            mode=OnboardingMode(onboarding_data.get("mode", "standard")),
            persona=OnboardingPersona(onboarding_data.get("persona", "default")),
            first_task_title=onboarding_data.get("first_task_title"),
            next_step_choice=onboarding_data.get("next_step_choice"),
            reflection=onboarding_data.get("reflection"),
            started_at=datetime.fromisoformat(onboarding_data["started_at"]),
            completed_at=datetime.fromisoformat(onboarding_data["completed_at"])
            if onboarding_data.get("completed_at")
            else None,
        )

    async def complete_step(
        self,
        profile_id: uuid.UUID,
        step_id: str,
        data: dict[str, Any],
    ) -> OnboardingState:
        """Complete an onboarding step and advance."""
        state = await self.get_onboarding_state(profile_id)
        if not state:
            raise ValueError("Onboarding not initialized or already completed")

        flow = self.get_flow(state.mode)
        if state.current_step >= len(flow.steps):
            raise ValueError("Onboarding already completed")

        current_step = flow.steps[state.current_step]
        if current_step.id != step_id:
            raise ValueError(f"Expected step {current_step.id}, got {step_id}")

        # Build complete updates dict preserving all existing fields
        updates: dict[str, Any] = {
            "completed": state.completed,
            "current_step": state.current_step + 1,
            "mode": state.mode.value,
            "persona": state.persona.value,
            "first_task_title": state.first_task_title,
            "next_step_choice": state.next_step_choice,
            "reflection": state.reflection,
            "started_at": state.started_at.isoformat(),
            "completed_at": state.completed_at.isoformat() if state.completed_at else None,
        }

        if step_id == "capture_task":
            task_title = data.get("title", "").strip()
            if task_title:
                # Create the task immediately for immediate value
                await self._create_first_task(profile_id, task_title)
                updates["first_task_title"] = task_title
        elif step_id == "pick_next_step":
            updates["next_step_choice"] = data.get("choice")
            # Execute the chosen next step
            await self._execute_next_step(profile_id, data.get("choice"), state.persona)
        elif step_id == "write_reflection":
            updates["reflection"] = data.get("reflection")

        # Check if flow is complete
        if updates["current_step"] >= len(flow.steps):
            updates["completed"] = True
            updates["completed_at"] = datetime.now(UTC).isoformat()

        # Save updated state
        await self._preferences.patch(profile_id, {"onboarding_state": updates})

        # Return updated state
        return OnboardingState(
            profile_id=profile_id,
            completed=updates.get("completed", False),
            current_step=updates["current_step"],
            mode=state.mode,
            persona=state.persona,
            first_task_title=updates.get("first_task_title"),
            next_step_choice=updates.get("next_step_choice"),
            reflection=updates.get("reflection"),
            started_at=state.started_at,
            completed_at=datetime.fromisoformat(updates["completed_at"])
            if updates.get("completed_at")
            else None,
        )

    async def skip_step(self, profile_id: uuid.UUID, step_id: str) -> OnboardingState:
        """Skip an onboarding step."""
        state = await self.get_onboarding_state(profile_id)
        if not state:
            raise ValueError("Onboarding not initialized or already completed")

        flow = self.get_flow(state.mode)
        if state.current_step >= len(flow.steps):
            raise ValueError("Onboarding already completed")

        current_step = flow.steps[state.current_step]
        if current_step.id != step_id:
            raise ValueError(f"Expected step {current_step.id}, got {step_id}")

        if not current_step.skippable:
            raise ValueError(f"Step {step_id} is not skippable")

        # Build complete updates dict preserving all existing fields
        updates: dict[str, Any] = {
            "completed": state.completed,
            "current_step": state.current_step + 1,
            "mode": state.mode.value,
            "persona": state.persona.value,
            "first_task_title": state.first_task_title,
            "next_step_choice": state.next_step_choice,
            "reflection": state.reflection,
            "started_at": state.started_at.isoformat(),
            "completed_at": state.completed_at.isoformat() if state.completed_at else None,
        }

        # Check if flow is complete
        if updates["current_step"] >= len(flow.steps):
            updates["completed"] = True
            updates["completed_at"] = datetime.now(UTC).isoformat()

        await self._preferences.patch(profile_id, {"onboarding_state": updates})

        return OnboardingState(
            profile_id=profile_id,
            completed=updates.get("completed", False),
            current_step=updates["current_step"],
            mode=state.mode,
            persona=state.persona,
            first_task_title=updates.get("first_task_title"),
            next_step_choice=updates.get("next_step_choice"),
            reflection=updates.get("reflection"),
            started_at=state.started_at,
            completed_at=datetime.fromisoformat(updates["completed_at"])
            if updates.get("completed_at")
            else None,
        )

    async def complete_onboarding(self, profile_id: uuid.UUID) -> dict[str, Any]:
        """Mark onboarding as complete and return dashboard data."""
        state = await self.get_onboarding_state(profile_id)
        if not state:
            raise ValueError("Onboarding not initialized or already completed")

        flow = self.get_flow(state.mode)
        if state.current_step < len(flow.steps):
            # Auto-complete remaining steps
            updates = {"completed": True, "completed_at": datetime.now(UTC).isoformat()}
            await self._preferences.patch(profile_id, {"onboarding_state": updates})

        # Mark onboarding as fully completed in preferences
        await self._preferences.patch(profile_id, {"onboarding_completed": True})

        # Return immediate value: Today view data with first task
        return await self._get_today_view(profile_id)

    async def _create_first_task(self, profile_id: uuid.UUID, title: str) -> dict[str, Any]:
        """Create the user's first task."""
        from orovi.application.dto.task_dto import TaskCreate
        from orovi.infrastructure.database.models.all_models import TaskType

        task_data = TaskCreate(
            title=title,
            task_type=TaskType.PERSONAL,
            priority="medium",
            subtasks=[],
        )

        # Get household_id from profile
        profile = await self._store.get("profiles", profile_id)
        household_id = profile.get("household_id") if profile else profile_id

        return await self._tasks.create_task(
            task_data,
            creator_id=profile_id,
            household_id=household_id or profile_id,
        )

    async def _execute_next_step(
        self,
        profile_id: uuid.UUID,
        choice: str | None,
        persona: OnboardingPersona,
    ) -> None:
        """Execute the user's chosen next step."""
        if not choice or choice == "skip":
            return

        if choice == "focus_session":
            # Could trigger a focus session creation
            pass
        elif choice == "journal":
            # Could create a journal entry stub
            pass
        elif choice == "plan_day":
            # Could trigger planner
            pass
        elif choice == "guided_tour":
            # Could set preference for guided tour
            await self._preferences.patch(profile_id, {"show_guided_tour": True})
        elif choice == "voice_capture":
            # Could enable voice input mode
            await self._preferences.patch(profile_id, {"voice_input_enabled": True})

    async def _get_today_view(self, profile_id: uuid.UUID) -> dict[str, Any]:
        """Get the Today view data for immediate value display."""
        # Get tasks for today
        tasks = await self._tasks.list_tasks(profile_id)
        pending_tasks = [t for t in tasks if t.get("status") == "pending"]

        # Read an existing entry without creating empty journal data during setup.
        entries = await self._store.list("journal_entries", filters={"profile_id": profile_id})
        today_entry = next(
            (
                entry
                for entry in entries
                if str(entry.get("entry_date")) == datetime.now(UTC).date().isoformat()
            ),
            None,
        )

        # Get time overview
        profile = await self._store.get("profiles", profile_id)
        household_id = profile.get("household_id") if profile else profile_id

        from orovi.application.services.briefing_service import BriefingService

        briefing = BriefingService(self._store)
        briefing_result = await briefing.get_briefing(
            household_id=str(household_id),
            kind="morning",
            profile_id=str(profile_id),
        )

        event_count = len(briefing_result.get("calendar_events_real", []))
        task_count = len(pending_tasks)

        return {
            "first_task": pending_tasks[0] if pending_tasks else None,
            "task_count": task_count,
            "event_count": event_count,
            "journal_entry": {
                "id": str(today_entry["id"]),
                "content": today_entry.get("content", ""),
                "entry_date": str(today_entry["entry_date"]),
            }
            if today_entry
            else None,
            "focus_message": (
                f"Your first task is ready. "
                f"{event_count} calendar event(s), {task_count} task(s) today."
            ),
            "onboarding_complete": True,
        }

    async def get_flow_config(self, profile_id: uuid.UUID) -> dict[str, Any]:
        """Get the complete flow configuration for the frontend."""
        state = await self.get_onboarding_state(profile_id)

        if not state:
            # Check if onboarding already completed
            prefs = await self._preferences.read(profile_id)
            if prefs.get("onboarding_completed"):
                return {"completed": True}
            return {"initialized": False}

        flow = self.get_flow(state.mode)
        next_step_options = self.get_next_step_options(state.persona)

        current_step = (
            flow.steps[state.current_step] if state.current_step < len(flow.steps) else None
        )

        return {
            "initialized": True,
            "completed": state.completed,
            "mode": state.mode.value,
            "persona": state.persona.value,
            "current_step_index": state.current_step,
            "total_steps": len(flow.steps),
            "current_step": {
                "id": current_step.id,
                "title": current_step.title,
                "description": current_step.description,
                "skippable": current_step.skippable,
                "component": current_step.component,
                "estimated_seconds": current_step.estimated_seconds,
            }
            if current_step
            else None,
            "flow_config": {
                "show_progress": flow.show_progress,
                "auto_advance_on_skip": flow.auto_advance_on_skip,
                "voice_input_enabled": flow.voice_input_enabled,
                "larger_text": flow.larger_text,
                "simplified_language": flow.simplified_language,
                "guided_tooltips": flow.guided_tooltips,
                "total_estimated_seconds": flow.total_estimated_seconds,
            },
            "next_step_options": next_step_options,
            "collected_data": {
                "first_task_title": state.first_task_title,
                "next_step_choice": state.next_step_choice,
                "reflection": state.reflection,
            },
            "progress_percent": int((state.current_step / len(flow.steps)) * 100)
            if flow.steps
            else 100,
        }
