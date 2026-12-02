"""Goal application service."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from orovi.application.dto.goal_dto import (
    GoalCreateIn,
    GoalUpdateIn,
    MilestoneCreateIn,
    MilestoneStatus,
    MilestoneUpdateIn,
)
from orovi.infrastructure.storage.table_store import TableStore


def rollup_milestone_progress(milestones: list[dict[str, Any]]) -> int | None:
    """Compute a goal's ``progress_percent`` from its milestones.

    Rule: completed milestones count as 100; every other milestone
    contributes its own ``progress_percent``. The goal's value is the
    rounded average. Returns ``None`` when there are no milestones so
    callers can fall back to the stored / client-set value (a
    milestone-less goal keeps a manual percentage).
    """

    if not milestones:
        return None
    total = 0
    for milestone in milestones:
        if milestone.get("status") == MilestoneStatus.COMPLETED.value:
            total += 100
        else:
            total += int(milestone.get("progress_percent") or 0)
    return round(total / len(milestones))


class GoalService:
    """Application service for goal management.

    Goals are owned by a profile (``profile_id`` on the row, exposed
    as ``owner_id`` on the wire) and scoped to a household. Milestones
    live in their own table and are attached to the aggregate by this
    service, mirroring the task/subtask pattern.
    """

    TABLE = "goals"
    MILESTONE_TABLE = "goal_milestones"
    TASK_TABLE = "tasks"

    def __init__(self, primary_store: TableStore) -> None:
        self._primary = primary_store

    async def _owned_goal(self, goal_id: uuid.UUID, profile_id: uuid.UUID) -> dict[str, Any] | None:
        goal = await self._primary.get(self.TABLE, goal_id)
        if goal is None:
            return None
        if str(goal.get("profile_id")) != str(profile_id):
            return None
        return goal

    async def _milestones_for(self, goal_id: uuid.UUID) -> list[dict[str, Any]]:
        milestones = list(
            await self._primary.list(self.MILESTONE_TABLE, filters={"goal_id": goal_id})
        )
        return sorted(milestones, key=lambda m: int(m.get("sort_order") or 0))

    async def _related_task_ids_for(
        self, goal_id: uuid.UUID, profile_id: uuid.UUID
    ) -> list[uuid.UUID]:
        """Ids of every task linked to this goal (``tasks.goal_id``)."""

        tasks = await self._primary.list(
            self.TASK_TABLE, filters={"goal_id": goal_id, "owner_id": profile_id}
        )
        return [uuid.UUID(str(t["id"])) for t in tasks]

    async def list_goals(self, profile_id: uuid.UUID) -> list[dict[str, Any]]:
        goals = list(await self._primary.list(self.TABLE, filters={"profile_id": profile_id}))
        for goal in goals:
            goal["milestones"] = await self._milestones_for(goal["id"])
            goal["related_task_ids"] = await self._related_task_ids_for(goal["id"], profile_id)
        return goals

    async def get_goal(self, goal_id: uuid.UUID, profile_id: uuid.UUID) -> dict[str, Any] | None:
        goal = await self._owned_goal(goal_id, profile_id)
        if goal is None:
            return None
        goal["milestones"] = await self._milestones_for(goal_id)
        goal["related_task_ids"] = await self._related_task_ids_for(goal_id, profile_id)
        return goal

    async def create_goal(
        self,
        data: GoalCreateIn,
        profile_id: uuid.UUID,
        household_id: uuid.UUID,
    ) -> dict[str, Any]:
        record = data.model_dump(exclude={"milestones", "target_date"})
        record["profile_id"] = profile_id
        record["household_id"] = household_id
        record["target_date"] = data.target_date.date() if data.target_date else None
        record["is_completed"] = False
        record["completed_at"] = None

        goal = await self._primary.insert(self.TABLE, record)

        for milestone_data in data.milestones:
            milestone_record = milestone_data.model_dump(exclude={"target_date"})
            milestone_record["goal_id"] = goal["id"]
            milestone_record["target_date"] = (
                milestone_data.target_date.date() if milestone_data.target_date else None
            )
            milestone_record["status"] = MilestoneStatus.PENDING.value
            milestone_record["completed_at"] = None
            milestone_record["progress_percent"] = 0
            await self._primary.insert(self.MILESTONE_TABLE, milestone_record)

        goal["milestones"] = await self._milestones_for(goal["id"])
        goal["related_task_ids"] = []
        await self._apply_rollup(goal)
        return goal

    async def update_goal(
        self,
        goal_id: uuid.UUID,
        data: GoalUpdateIn,
        profile_id: uuid.UUID,
    ) -> dict[str, Any] | None:
        if await self._owned_goal(goal_id, profile_id) is None:
            return None

        record: dict[str, Any] = {}
        for key, value in data.model_dump(exclude_unset=True).items():
            if value is None:
                continue
            if key == "target_date":
                record[key] = value.date()
            elif key == "area" or key == "status":
                record[key] = value.value if hasattr(value, "value") else value
            else:
                record[key] = value

        if "status" in record:
            if record["status"] == "completed":
                record["is_completed"] = True
                record["completed_at"] = datetime.now(UTC)
            elif record["status"] in ("active", "paused"):
                record["is_completed"] = False
                record["completed_at"] = None

        updated = (
            await self._primary.update(self.TABLE, goal_id, record)
            if record
            else await self._primary.get(self.TABLE, goal_id)
        )
        if updated is None:
            return None
        updated["milestones"] = await self._milestones_for(goal_id)
        updated["related_task_ids"] = await self._related_task_ids_for(goal_id, profile_id)
        await self._apply_rollup(updated)
        return updated

    async def delete_goal(self, goal_id: uuid.UUID, profile_id: uuid.UUID) -> bool:
        if await self._owned_goal(goal_id, profile_id) is None:
            return False
        return await self._primary.delete(self.TABLE, goal_id)

    # ------------------------------------------------------------------
    # Milestones
    # ------------------------------------------------------------------

    async def create_milestone(
        self,
        goal_id: uuid.UUID,
        data: MilestoneCreateIn,
        profile_id: uuid.UUID,
    ) -> dict[str, Any] | None:
        """Append a milestone to an owned goal, assigning the next
        ``sort_order`` after the current tail. Returns the created
        milestone, or ``None`` when the goal is missing / not owned.
        """

        if await self._owned_goal(goal_id, profile_id) is None:
            return None
        existing = await self._milestones_for(goal_id)
        next_order = max((int(m.get("sort_order") or 0) for m in existing), default=-1) + 1
        record = data.model_dump(exclude={"target_date"})
        record["goal_id"] = goal_id
        record["target_date"] = data.target_date.date() if data.target_date else None
        record["status"] = MilestoneStatus.PENDING.value
        record["completed_at"] = None
        record["progress_percent"] = 0
        record["sort_order"] = next_order
        milestone = await self._primary.insert(self.MILESTONE_TABLE, record)
        # Re-roll the owning goal's progress (a new pending milestone
        # dilutes the completed ratio).
        goal = await self._primary.get(self.TABLE, goal_id)
        if goal is not None:
            goal["milestones"] = await self._milestones_for(goal_id)
            await self._apply_rollup(goal)
        return milestone

    async def delete_milestone(
        self,
        goal_id: uuid.UUID,
        milestone_id: uuid.UUID,
        profile_id: uuid.UUID,
    ) -> bool:
        """Delete a milestone inside an owned goal and re-roll the goal.
        Returns ``False`` when the goal is missing / not owned or the
        milestone does not belong to it."""

        if await self._owned_goal(goal_id, profile_id) is None:
            return False
        milestone = await self._primary.get(self.MILESTONE_TABLE, milestone_id)
        if milestone is None or str(milestone.get("goal_id")) != str(goal_id):
            return False
        deleted = await self._primary.delete(self.MILESTONE_TABLE, milestone_id)
        if deleted:
            goal = await self._primary.get(self.TABLE, goal_id)
            if goal is not None:
                goal["milestones"] = await self._milestones_for(goal_id)
                await self._apply_rollup(goal)
        return deleted

    async def reorder_milestones(
        self,
        goal_id: uuid.UUID,
        ordered_ids: list[uuid.UUID],
        profile_id: uuid.UUID,
    ) -> list[dict[str, Any]] | None:
        """Apply a full ordering to a goal's milestones.

        ``ordered_ids`` must be a permutation of the goal's existing
        milestone ids; each milestone's ``sort_order`` is set to its
        index. Returns the reordered milestones, or ``None`` when the
        goal is missing / not owned or the id set does not match.
        """

        if await self._owned_goal(goal_id, profile_id) is None:
            return None
        existing = await self._milestones_for(goal_id)
        existing_ids = {m["id"] for m in existing}
        if len(ordered_ids) != len(existing_ids) or set(ordered_ids) != existing_ids:
            return None
        for index, milestone_id in enumerate(ordered_ids):
            await self._primary.update(self.MILESTONE_TABLE, milestone_id, {"sort_order": index})
        return await self._milestones_for(goal_id)

    async def update_milestone(
        self,
        goal_id: uuid.UUID,
        milestone_id: uuid.UUID,
        data: MilestoneUpdateIn,
        profile_id: uuid.UUID,
    ) -> dict[str, Any] | None:
        """Patch a milestone inside an owned goal.

        On completion (status → ``completed``) the milestone's
        ``completed_at`` is stamped and the goal's ``progress_percent``
        is re-rolled-up from the full milestone set.
        """

        if await self._owned_goal(goal_id, profile_id) is None:
            return None
        milestone = await self._primary.get(self.MILESTONE_TABLE, milestone_id)
        if milestone is None or str(milestone.get("goal_id")) != str(goal_id):
            return None

        record: dict[str, Any] = {}
        for key, value in data.model_dump(exclude_unset=True).items():
            if value is None:
                continue
            if key == "target_date":
                record[key] = value.date()
            elif key == "status":
                record[key] = value.value if hasattr(value, "value") else value
            else:
                record[key] = value

        if "status" in record:
            if record["status"] == MilestoneStatus.COMPLETED.value:
                record["completed_at"] = datetime.now(UTC)
                record["progress_percent"] = 100
            elif record["status"] in (
                MilestoneStatus.PENDING.value,
                MilestoneStatus.IN_PROGRESS.value,
            ):
                # Re-opening a completed milestone resets its progress
                # unless the caller supplied an explicit partial value.
                record["completed_at"] = None
                if "progress_percent" not in record:
                    record["progress_percent"] = 0

        updated = (
            await self._primary.update(self.MILESTONE_TABLE, milestone_id, record)
            if record
            else milestone
        )
        if updated is None:
            return None

        # Re-roll the owning goal's progress so a milestone flip is
        # immediately reflected in the goal wire shape.
        goal = await self._primary.get(self.TABLE, goal_id)
        if goal is not None:
            goal["milestones"] = await self._milestones_for(goal_id)
            await self._apply_rollup(goal)
        return updated

    async def backfill_progress(self) -> int:
        """Recompute ``progress_percent`` for every existing goal from
        its current milestone set. Returns the number of goals updated.

        Goals without milestones are left untouched (they keep a manual
        percentage). Run once after deploying this feature to repair
        rows created before the rollup existed.
        """

        goals = list(await self._primary.list(self.TABLE))
        updated = 0
        for goal in goals:
            goal["milestones"] = await self._milestones_for(goal["id"])
            rollup = rollup_milestone_progress(goal["milestones"])
            if rollup is None:
                continue
            if int(goal.get("progress_percent") or 0) != rollup:
                await self._primary.update(self.TABLE, goal["id"], {"progress_percent": rollup})
                updated += 1
        return updated

    # ------------------------------------------------------------------
    # Internal
    # ------------------------------------------------------------------

    async def _apply_rollup(self, goal: dict[str, Any]) -> None:
        """Persist the milestone-derived progress on ``goal`` in place.

        Only writes when the goal has milestones (a milestone-less goal
        keeps the client-set / stored percentage).
        """

        rollup = rollup_milestone_progress(goal.get("milestones") or [])
        if rollup is None:
            return
        await self._primary.update(self.TABLE, goal["id"], {"progress_percent": rollup})
        goal["progress_percent"] = rollup
