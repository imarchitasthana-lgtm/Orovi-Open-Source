import type {
  Goal,
  GoalArea,
  GoalStatus,
  Milestone,
  MilestoneStatus,
} from "./types";

// Re-export the domain types so tests can co-import `type Goal`
// alongside the fixture instances from a single module.
export type { Goal, GoalArea, GoalStatus, Milestone, MilestoneStatus };

/**
 * Orovi — goal + milestone fixtures.
 *
 * Pinned ISO timestamps so derivations are deterministic across
 * runs. The `now` value exported from this file is the only clock
 * the fixture-aware tests are allowed to consult; ad-hoc `new Date()`
 * calls in tests are a smell.
 *
 * Fixtures intentionally cover both healthy and stalled goals so
 * the AI coaching cues (derive-insights) and the health score
 * (derive-health) have realistic inputs in tests.
 */

export const GOAL_FIXTURE_NOW = new Date("2026-07-28T12:00:00.000Z");
export const GOAL_FIXTURE_DAY_MS = 24 * 60 * 60 * 1000;

/** Tiny helper: convert "days from NOW" to a stable ISO timestamp. */
export function fromNow(days: number, hour = 12): string {
  const stamp = new Date(GOAL_FIXTURE_NOW.getTime() + days * GOAL_FIXTURE_DAY_MS);
  stamp.setUTCHours(hour, 0, 0, 0);
  return stamp.toISOString();
}

function milestone(
  partial: Partial<Milestone> & Pick<Milestone, "id" | "title" | "goal_id">,
): Milestone {
  return {
    description: null,
    target_date: null,
    completed_at: null,
    status: "pending" as MilestoneStatus,
    sort_order: 0,
    progress_percent: 0,
    related_task_ids: [],
    ...partial,
  };
}

const HEALTHY_GOAL_GOAL_ID = "11111111-1111-4111-8111-111111111111";
const STALLED_GOAL_ID = "22222222-2222-4222-8222-222222222222";
const NEW_GOAL_ID = "33333333-3333-4333-8333-333333333333";

export const HEALTHY_GOAL: Goal = {
  id: HEALTHY_GOAL_GOAL_ID,
  owner_id: "00000000-0000-4000-8000-000000000001",
  household_id: "00000000-0000-4000-8000-000000000002",
  title: "Launch the website before the school year starts",
  description: "Public site, blog, and signup ready by September.",
  motivation:
    "If I have a live site I can send real work to real people instead of a Notion page.",
  area: "business" as GoalArea,
  custom_area_label: null,
  status: "active" as GoalStatus,
  importance: 5,
  created_at: fromNow(-90),
  updated_at: fromNow(-7),
  target_date: fromNow(40),
  completed_at: null,
  progress_percent: 60,
  related_task_ids: ["task-essay-1", "task-design-2"],
  related_habit_ids: ["habit-write-1"],
  related_note_ids: ["note-brand-1"],
  milestones: [
    milestone({
      id: "ms-1",
      goal_id: HEALTHY_GOAL_GOAL_ID,
      title: "Research",
      description: "Three competitor audits and a positioning doc.",
      target_date: fromNow(-60),
      completed_at: fromNow(-55),
      status: "completed",
      sort_order: 0,
      progress_percent: 100,
    }),
    milestone({
      id: "ms-2",
      goal_id: HEALTHY_GOAL_GOAL_ID,
      title: "Design",
      description: "Hero, typography, and one full page in Figma.",
      target_date: fromNow(-30),
      completed_at: fromNow(-22),
      status: "completed",
      sort_order: 1,
      progress_percent: 100,
    }),
    milestone({
      id: "ms-3",
      goal_id: HEALTHY_GOAL_GOAL_ID,
      title: "Build",
      description: "Site + blog + signup endpoint.",
      target_date: fromNow(15),
      completed_at: null,
      status: "in_progress",
      sort_order: 2,
      progress_percent: 55,
      related_task_ids: ["task-essay-1"],
    }),
    milestone({
      id: "ms-4",
      goal_id: HEALTHY_GOAL_GOAL_ID,
      title: "Test",
      description: "Lighthouse, accessibility, smoke tests.",
      target_date: fromNow(30),
      completed_at: null,
      status: "pending",
      sort_order: 3,
      progress_percent: 0,
    }),
    milestone({
      id: "ms-5",
      goal_id: HEALTHY_GOAL_GOAL_ID,
      title: "Launch",
      description: "Press kit, announcement post, socials.",
      target_date: fromNow(40),
      completed_at: null,
      status: "pending",
      sort_order: 4,
      progress_percent: 0,
    }),
  ],
};

export const STALLED_GOAL: Goal = {
  id: STALLED_GOAL_ID,
  owner_id: "00000000-0000-4000-8000-000000000001",
  household_id: "00000000-0000-4000-8000-000000000002",
  title: "Read more this year",
  description: "One book a month.",
  motivation: "I want better inputs.",
  area: "learning" as GoalArea,
  custom_area_label: null,
  status: "active" as GoalStatus,
  importance: 3,
  created_at: fromNow(-180),
  updated_at: fromNow(-22),
  target_date: fromNow(120),
  completed_at: null,
  progress_percent: 30,
  related_task_ids: [],
  related_habit_ids: [],
  related_note_ids: [],
  milestones: [
    milestone({
      id: "ms-r1",
      goal_id: STALLED_GOAL_ID,
      title: "January — Atomic Habits",
      target_date: fromNow(-150),
      completed_at: fromNow(-140),
      status: "completed",
      sort_order: 0,
      progress_percent: 100,
    }),
    milestone({
      id: "ms-r2",
      goal_id: STALLED_GOAL_ID,
      title: "February — Deep Work",
      target_date: fromNow(-120),
      completed_at: fromNow(-110),
      status: "completed",
      sort_order: 1,
      progress_percent: 100,
    }),
    milestone({
      id: "ms-r3",
      goal_id: STALLED_GOAL_ID,
      title: "March — Thinking in Bets",
      target_date: fromNow(-90),
      completed_at: fromNow(-78),
      status: "completed",
      sort_order: 2,
      progress_percent: 100,
    }),
    milestone({
      id: "ms-r4",
      goal_id: STALLED_GOAL_ID,
      title: "April — The Inner Game of Tennis",
      target_date: fromNow(-60),
      completed_at: null,
      status: "pending",
      sort_order: 3,
      progress_percent: 0,
    }),
  ],
};

export const NEW_GOAL: Goal = {
  id: NEW_GOAL_ID,
  owner_id: "00000000-0000-4000-8000-000000000001",
  household_id: "00000000-0000-4000-8000-000000000002",
  title: "Stay consistent with evening walks",
  description: null,
  motivation: "It calms the day before sleep starts.",
  area: "health" as GoalArea,
  custom_area_label: null,
  status: "active" as GoalStatus,
  importance: 4,
  created_at: fromNow(-3),
  updated_at: fromNow(-1),
  target_date: fromNow(60),
  completed_at: null,
  progress_percent: 10,
  related_task_ids: [],
  related_habit_ids: [],
  related_note_ids: [],
  milestones: [
    milestone({
      id: "ms-w1",
      goal_id: NEW_GOAL_ID,
      title: "Walk every evening for two weeks",
      target_date: fromNow(11),
      completed_at: null,
      status: "in_progress",
      sort_order: 0,
      progress_percent: 40,
    }),
  ],
};

export const ALL_GOALS: Goal[] = [HEALTHY_GOAL, STALLED_GOAL, NEW_GOAL];

export const ARCHIVED_GOALS: Goal[] = [
  {
    ...STALLED_GOAL,
    id: "44444444-4444-4444-8444-444444444444",
    title: "Run a 5K",
    status: "completed",
    progress_percent: 100,
    completed_at: fromNow(-200),
    target_date: fromNow(-180),
    milestones: [
      milestone({
        id: "ms-5k-1",
        goal_id: "44444444-4444-4444-8444-444444444444",
        title: "Run 3K without stopping",
        target_date: fromNow(-220),
        completed_at: fromNow(-210),
        status: "completed",
        progress_percent: 100,
      }),
    ],
  },
];
