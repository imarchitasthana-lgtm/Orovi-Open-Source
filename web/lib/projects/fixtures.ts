/**
 * Orovi — projects fixtures.
 *
 * Deterministic sample data for every projects view. Built around
 * `PROJECTS_FIXTURE_NOW = 2026-08-13T09:00:00Z` (Thursday morning,
 * 3 days after the analytics layer's 2026-08-10 anchor).
 *
 * Why this matters: project health bands, milestone status orderings,
 * and weekly-summary timings all rely on this anchor. Stamping any
 * test or demo with this single ISO keeps the entire layer
 * deterministic across CI and recordings.
 *
 * DO NOT export any function that takes a Date, fetches over the
 * network, or reads from storage. Pure data only.
 */

import {
  DEFAULT_PROJECT_PREFS,
  PROJECTS_FIXTURE_DAY_MS,
  PROJECTS_FIXTURE_NOW,
  PROJECTS_PRIVACY_STATEMENT,
  PROJECTS_WEEK_DAYS,
  PROJECTS_WEEK_MS,
  PROJECT_HEALTH_BANDS,
  PROJECT_INSIGHT_DIMENSIONS,
  PROJECT_TEMPLATES,
  PROJECT_VIEWS,
  VIEWS_FIRST_CLASS,
  type EmptyVariant,
  type Project,
  type ProjectActivity,
  type ProjectEmptyState,
  type ProjectHealth,
  type ProjectInsight,
  type ProjectMember,
  type ProjectMilestone,
  type ProjectPreferences,
  type ProjectRecommendations,
  type ProjectSummary,
  type ProjectTemplateBlueprint,
  type ProjectTemplateKind,
  type ProjectView,
  type ProjectViewState,
} from "./types";

// ──────────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────────

function isoDaysFromNow(daysFromNow: number, anchorIso: string = PROJECTS_FIXTURE_NOW): string {
  const anchor = new Date(anchorIso).getTime();
  return new Date(anchor + daysFromNow * PROJECTS_FIXTURE_DAY_MS).toISOString();
}

export function daysAgo(
  iso: string,
  anchorIso: string = PROJECTS_FIXTURE_NOW,
): number | null {
  const stamp = new Date(iso).getTime();
  if (Number.isNaN(stamp)) return null;
  const anchor = new Date(anchorIso).getTime();
  return Math.floor((anchor - stamp) / PROJECTS_FIXTURE_DAY_MS);
}

// ──────────────────────────────────────────────────────────────────────────
// 6 sample projects
// ──────────────────────────────────────────────────────────────────────────

const p1Milestones: ProjectMilestone[] = [
  {
    id: "p1m1",
    project_id: "proj-launch-saas",
    title: "Validate the launch narrative",
    description: "Land the value-prop in two sentences with three target users.",
    target_date: isoDaysFromNow(14),
    completed_at: isoDaysFromNow(-7),
    status: "completed",
    sort_order: 0,
    progress_percent: 100,
    related_goal_ids: ["goal-business"],
    related_task_ids: ["task-launch-narrative"],
  },
  {
    id: "p1m2",
    project_id: "proj-launch-saas",
    title: "Wire payment + trial onboarding",
    description: "Stripe in trial mode, two pricing tiers, email sequence.",
    target_date: isoDaysFromNow(28),
    completed_at: null,
    status: "in_progress",
    sort_order: 1,
    progress_percent: 35,
    related_goal_ids: ["goal-business"],
    related_task_ids: [],
  },
  {
    id: "p1m3",
    project_id: "proj-launch-saas",
    title: "Public launch post + 3 warm communities",
    description: "Ship landing page to Product Hunt, Indie Hackers, HN.",
    target_date: isoDaysFromNow(42),
    completed_at: null,
    status: "pending",
    sort_order: 2,
    progress_percent: 0,
    related_goal_ids: ["goal-business"],
    related_task_ids: [],
  },
];

const p2Milestones: ProjectMilestone[] = [
  {
    id: "p2m1",
    project_id: "proj-bio-exam",
    title: "Outline chapter 1–8 in one note",
    description: null,
    target_date: isoDaysFromNow(3),
    completed_at: isoDaysFromNow(-2),
    status: "completed",
    sort_order: 0,
    progress_percent: 100,
    related_goal_ids: ["goal-bio"],
    related_task_ids: [],
  },
  {
    id: "p2m2",
    project_id: "proj-bio-exam",
    title: "Active-recall deck for chapters 9–14",
    description: null,
    target_date: isoDaysFromNow(7),
    completed_at: null,
    status: "in_progress",
    sort_order: 1,
    progress_percent: 60,
    related_goal_ids: ["goal-bio"],
    related_task_ids: ["task-bio-flashcards"],
  },
  {
    id: "p2m3",
    project_id: "proj-bio-exam",
    title: "Practice exam (timed)",
    description: null,
    target_date: isoDaysFromNow(11),
    completed_at: null,
    status: "pending",
    sort_order: 2,
    progress_percent: 0,
    related_goal_ids: ["goal-bio"],
    related_task_ids: [],
  },
];

const p3Milestones: ProjectMilestone[] = [
  {
    id: "p3m1",
    project_id: "proj-game-design",
    title: "Mechanics one-pager",
    description: null,
    target_date: isoDaysFromNow(-3),
    completed_at: isoDaysFromNow(-14),
    status: "completed",
    sort_order: 0,
    progress_percent: 100,
    related_goal_ids: [],
    related_task_ids: [],
  },
  {
    id: "p3m2",
    project_id: "proj-game-design",
    title: "Paper prototype + 3 friend tests",
    description: null,
    target_date: isoDaysFromNow(10),
    completed_at: null,
    status: "pending",
    sort_order: 1,
    progress_percent: 5,
    related_goal_ids: [],
    related_task_ids: [],
  },
  {
    id: "p3m3",
    project_id: "proj-game-design",
    title: "Build digital prototype in Godot",
    description: null,
    target_date: isoDaysFromNow(45),
    completed_at: null,
    status: "pending",
    sort_order: 2,
    progress_percent: 0,
    related_goal_ids: [],
    related_task_ids: [],
  },
];

const p4Milestones: ProjectMilestone[] = [
  {
    id: "p4m1",
    project_id: "proj-athens-trip",
    title: "Book flights + 1 central stay",
    description: null,
    target_date: isoDaysFromNow(20),
    completed_at: isoDaysFromNow(-1),
    status: "completed",
    sort_order: 0,
    progress_percent: 100,
    related_goal_ids: [],
    related_task_ids: [],
  },
  {
    id: "p4m2",
    project_id: "proj-athens-trip",
    title: "Day-by-day itinerary",
    description: null,
    target_date: isoDaysFromNow(35),
    completed_at: null,
    status: "pending",
    sort_order: 1,
    progress_percent: 30,
    related_goal_ids: [],
    related_task_ids: [],
  },
];

const p5Milestones: ProjectMilestone[] = [
  {
    id: "p5m1",
    project_id: "proj-marathon-prep",
    title: "Hit week 8 of training plan",
    description: "Long run 18 km on Sunday.",
    target_date: isoDaysFromNow(5),
    completed_at: isoDaysFromNow(-3),
    status: "completed",
    sort_order: 0,
    progress_percent: 100,
    related_goal_ids: ["goal-health"],
    related_task_ids: [],
  },
  {
    id: "p5m2",
    project_id: "proj-marathon-prep",
    title: "Strength work ×2 + 1 mobility session",
    description: null,
    target_date: isoDaysFromNow(8),
    completed_at: null,
    status: "in_progress",
    sort_order: 1,
    progress_percent: 50,
    related_goal_ids: [],
    related_task_ids: [],
  },
];

const p6Milestones: ProjectMilestone[] = [
  {
    id: "p6m1",
    project_id: "proj-systems-thinking",
    title: "Read 2 chapters + reflection note",
    description: null,
    target_date: isoDaysFromNow(7),
    completed_at: isoDaysFromNow(-12),
    status: "completed",
    sort_order: 0,
    progress_percent: 100,
    related_goal_ids: [],
    related_task_ids: [],
  },
  {
    id: "p6m2",
    project_id: "proj-systems-thinking",
    title: "Sketch the connections map",
    description: null,
    target_date: isoDaysFromNow(14),
    completed_at: null,
    status: "in_progress",
    sort_order: 1,
    progress_percent: 40,
    related_goal_ids: [],
    related_task_ids: [],
  },
];

function makeMembers(role: "owner" | "editor" | "viewer", joinedAt: string): ProjectMember[] {
  return [{ user_id: "user-self", role, joined_at: joinedAt }];
}

function emptyActivity(): ProjectActivity[] {
  return [];
}

export const SAMPLE_PROJECTS: Project[] = [
  {
    id: "proj-launch-saas",
    owner_id: "user-self",
    title: "Launch the SaaS",
    description: "Two-tier SaaS for indie research teams.",
    motivation: "Prove the product on a small audience before broader marketing.",
    status: "in_progress",
    kind: "business",
    custom_kind_label: null,
    importance: 5,
    template: "startup_launch",
    created_at: isoDaysFromNow(-30),
    updated_at: isoDaysFromNow(-1),
    target_date: isoDaysFromNow(45),
    completed_at: null,
    milestones: p1Milestones,
    connection_counts: [
      { kind: "task", count: 14, last_activity_at: isoDaysFromNow(-1) },
      { kind: "note", count: 6, last_activity_at: isoDaysFromNow(-2) },
      { kind: "memory", count: 3, last_activity_at: isoDaysFromNow(-7) },
      { kind: "journal", count: 4, last_activity_at: isoDaysFromNow(-3) },
    ],
    members: makeMembers("owner", isoDaysFromNow(-30)),
    activity: emptyActivity(),
  },
  {
    id: "proj-bio-exam",
    owner_id: "user-self",
    title: "Biology midterm",
    description: "Comprehensive exam covering chapters 1–14.",
    motivation: "Required for the cell-biology module.",
    status: "in_progress",
    kind: "school",
    custom_kind_label: null,
    importance: 5,
    template: "study_plan",
    created_at: isoDaysFromNow(-21),
    updated_at: isoDaysFromNow(-1),
    target_date: isoDaysFromNow(11),
    completed_at: null,
    milestones: p2Milestones,
    connection_counts: [
      { kind: "task", count: 8, last_activity_at: isoDaysFromNow(-1) },
      { kind: "note", count: 9, last_activity_at: isoDaysFromNow(-2) },
      { kind: "journal", count: 1, last_activity_at: isoDaysFromNow(-7) },
    ],
    members: makeMembers("owner", isoDaysFromNow(-21)),
    activity: emptyActivity(),
  },
  {
    id: "proj-game-design",
    owner_id: "user-self",
    title: "Fantasy co-op card game",
    description: "A 4-player tabletop game with a deck-builder twist.",
    motivation: "Side creative project — proof of concept before any digital build.",
    kind: "creative",
    custom_kind_label: null,
    importance: 3,
    template: "creative_project",
    created_at: isoDaysFromNow(-60),
    updated_at: isoDaysFromNow(-14),
    target_date: isoDaysFromNow(45),
    completed_at: null,
    status: "paused",
    milestones: p3Milestones,
    connection_counts: [
      { kind: "note", count: 12, last_activity_at: isoDaysFromNow(-14) },
      { kind: "memory", count: 1, last_activity_at: isoDaysFromNow(-21) },
    ],
    members: makeMembers("owner", isoDaysFromNow(-60)),
    activity: emptyActivity(),
  },
  {
    id: "proj-athens-trip",
    owner_id: "user-self",
    title: "Athens long weekend",
    description: "Five days in October, mostly walking + two dinners.",
    motivation: "First international trip since the start of the year.",
    status: "in_progress",
    kind: "trip",
    custom_kind_label: null,
    importance: 3,
    template: "trip_plan",
    created_at: isoDaysFromNow(-7),
    updated_at: isoDaysFromNow(-1),
    target_date: isoDaysFromNow(45),
    completed_at: null,
    milestones: p4Milestones,
    connection_counts: [
      { kind: "task", count: 3, last_activity_at: isoDaysFromNow(-1) },
      { kind: "memory", count: 1, last_activity_at: isoDaysFromNow(-7) },
    ],
    members: makeMembers("owner", isoDaysFromNow(-7)),
    activity: emptyActivity(),
  },
  {
    id: "proj-marathon-prep",
    owner_id: "user-self",
    title: "Marathon training block",
    description: "Eight-week prep block ahead of the autumn race.",
    motivation: "Finish strong + avoid injury.",
    status: "in_progress",
    kind: "health",
    custom_kind_label: null,
    importance: 4,
    template: "habit_change",
    created_at: isoDaysFromNow(-40),
    updated_at: isoDaysFromNow(-1),
    target_date: isoDaysFromNow(30),
    completed_at: null,
    milestones: p5Milestones,
    connection_counts: [
      { kind: "task", count: 12, last_activity_at: isoDaysFromNow(-1) },
      { kind: "journal", count: 5, last_activity_at: isoDaysFromNow(-2) },
    ],
    members: makeMembers("owner", isoDaysFromNow(-40)),
    activity: emptyActivity(),
  },
  {
    id: "proj-systems-thinking",
    owner_id: "user-self",
    title: "Systems thinking book club",
    description: "One chapter a week + reflection note in the workspace.",
    motivation: "Sharpen mental models for how projects behave under constraint.",
    status: "in_progress",
    kind: "learning",
    custom_kind_label: null,
    importance: 3,
    template: "learning_roadmap",
    created_at: isoDaysFromNow(-30),
    updated_at: isoDaysFromNow(-12),
    target_date: isoDaysFromNow(60),
    completed_at: null,
    milestones: p6Milestones,
    connection_counts: [
      { kind: "note", count: 4, last_activity_at: isoDaysFromNow(-12) },
    ],
    members: makeMembers("owner", isoDaysFromNow(-30)),
    activity: emptyActivity(),
  },
];

// ──────────────────────────────────────────────────────────────────────────
// Sample insights
// ──────────────────────────────────────────────────────────────────────────

export const SAMPLE_INSIGHTS: ProjectInsight[] = [
  {
    id: "insight-launch-payment-stuck",
    dimension: "blocker",
    severity: "urgent",
    title: "Payment milestone is 7 days behind schedule",
    body:
      "The Stripe wiring milestone is 35% complete and 7 days overdue. One focused afternoon plus a peer review closes it.",
    reason:
      "Project proj-launch-saas milestone progress_percent=35 AND target_date offset = +28 - 21 days passed = 7 days.",
    cta: { label: "Open milestone", href: "/projects/proj-launch-saas?m=p1m2" },
  },
  {
    id: "insight-bio-flashcards-due",
    dimension: "suggestion",
    severity: "advisory",
    title: "Active-recall deck is due in 7 days",
    body:
      "The flashcards milestone is 60% complete. A 90-minute focus block tomorrow finishes it.",
    reason:
      "Project proj-bio-exam milestone target_date offset = +7 days, progress_percent=60, status=in_progress.",
    cta: { label: "Block focus time", href: "/calendar/focus?project=proj-bio-exam" },
  },
  {
    id: "insight-game-design-paused-too-long",
    dimension: "momentum",
    severity: "advisory",
    title: "Game design has been quiet for 14 days",
    body:
      "The fantasy card-game project hasn't moved in two weeks. A 25-minute sketch session this Saturday would re-open it.",
    reason:
      "Project proj-game-design updated_at = -14 days; no recent activity; importance=3.",
    cta: { label: "Re-open project", href: "/projects/proj-game-design" },
  },
  {
    id: "insight-athens-itinerary-progress",
    dimension: "progress",
    severity: "info",
    title: "Athens itinerary is taking shape",
    body:
      "Day-by-day outline is 30% complete. Book the central stay before flights double in price.",
    reason:
      "Project proj-athens-trip milestone progress_percent=30 AND status=pending.",
  },
  {
    id: "insight-marathon-week-8-complete",
    dimension: "celebration",
    severity: "info",
    title: "Week 8 of marathon prep complete",
    body:
      "The strength milestone hit its target three days ahead. A rest day recovers the legs.",
    reason:
      "Milestone proj-marathon-prep-week-8 status=completed AND completed_at within last 3 days.",
  },
  {
    id: "insight-systems-thinking-quick-win",
    dimension: "suggestion",
    severity: "info",
    title: "One quick win reopens the book club",
    body:
      "The connection-map milestone is 40% complete; a 30-minute sketch tomorrow frees the next chapter.",
    reason:
      "Project proj-systems-thinking importance=3 AND milestone progress_percent=40, single owner.",
    cta: { label: "Open sketch milestone", href: "/projects/proj-systems-thinking?m=p6m2" },
  },
  {
    id: "insight-launch-overdue-public",
    dimension: "blocker",
    severity: "urgent",
    title: "Public launch post is 4 weeks away",
    body:
      "The launch milestone needs the Stripe tier finalized first. Setting a 1-week buffer avoids slippage.",
    reason:
      "Project proj-launch-saas target_date offset = +42 days AND dependency chain p1m3 -> p1m2 (35% done).",
  },
  {
    id: "insight-bio-practice-exam-risk",
    dimension: "momentum",
    severity: "advisory",
    title: "Practice exam hasn't been scheduled",
    body:
      "A 3-hour timed exam 4 days before the real exam is the difference between B and A.",
    reason:
      "Project proj-bio-exam has 3 milestones, target_date offset = +11 days, no practice exam explicitly logged.",
    cta: { label: "Add practice exam", href: "/projects/proj-bio-exam?m=new" },
  },
  {
    id: "insight-launch-correlated-goal",
    dimension: "suggestion",
    severity: "info",
    title: "The Launch goal mirrors this project",
    body:
      "Goal 'Launch the business' tracks the same arc — progress crosses over automatically.",
    reason: "Project proj-launch-saas related_goal_ids contains goal-business.",
    cta: { label: "Open goal", href: "/goals/goal-business" },
  },
  {
    id: "insight-athens-quiet-week",
    dimension: "progress",
    severity: "info",
    title: "Trip project is in the easy window",
    body:
      "Bookings done; the rest is shaping up. One evening a week lands the day-by-day plan.",
    reason:
      "Project proj-athens-trip target_date offset = +45 days AND last update -1 days; pacing healthy.",
  },
];

// ──────────────────────────────────────────────────────────────────────────
// Per-project health (one entry per sample project)
// ──────────────────────────────────────────────────────────────────────────

export const SAMPLE_HEALTH: Record<string, ProjectHealth> = {
  "proj-launch-saas": {
    score: 56,
    band: "needs_attention",
    drivers: [
      "Public launch milestone depends on payment tier (35% complete).",
      "Cadence has slowed the last two weeks.",
    ],
    breakdown: { progress: 11, momentum: 12, deadline: 6, idle: 0 },
  },
  "proj-bio-exam": {
    score: 71,
    band: "healthy",
    drivers: [
      "Active-recall deck is on rhythm.",
      "One practice exam slot will convert this to a Strong run.",
    ],
    breakdown: { progress: 4, momentum: 6, deadline: 9, idle: 0 },
  },
  "proj-game-design": {
    score: 33,
    band: "at_risk",
    drivers: [
      "The project has been quiet for 14 days.",
      "Future milestones still anchored — a single session reopens it.",
    ],
    breakdown: { progress: 14, momentum: 22, deadline: 0, idle: 19 },
  },
  "proj-athens-trip": {
    score: 78,
    band: "healthy",
    drivers: ["Bookings confirmed; itinerary forming steadily."],
    breakdown: { progress: 6, momentum: 3, deadline: 0, idle: 0 },
  },
  "proj-marathon-prep": {
    score: 67,
    band: "healthy",
    drivers: ["Strength block is on rhythm; recovery is the priority."],
    breakdown: { progress: 5, momentum: 6, deadline: 4, idle: 0 },
  },
  "proj-systems-thinking": {
    score: 51,
    band: "needs_attention",
    drivers: ["Quiet 12 days; one short sketch reanimates the project."],
    breakdown: { progress: 9, momentum: 6, deadline: 0, idle: 12 },
  },
};

// ──────────────────────────────────────────────────────────────────────────
// Per-project summary
// ──────────────────────────────────────────────────────────────────────────

export const SAMPLE_SUMMARY: Record<string, ProjectSummary> = {
  "proj-launch-saas": {
    project_id: "proj-launch-saas",
    status_line: "In progress · needs attention · 2 of 3 milestones underway",
    generated_at: PROJECTS_FIXTURE_NOW,
    status_detail: [
      {
        headline: "Payment wiring is the critical path",
        body:
          "Until the Stripe tier is live, the public-launch post waits. A focused afternoon closes the gap.",
        cta: { label: "Open milestone", href: "/projects/proj-launch-saas?m=p1m2" },
      },
    ],
    completed_recent: [
      "Validate the launch narrative · 7 days ago",
    ],
    current_blockers: [
      {
        headline: "Public launch post awaits payment tier",
        body:
          "The launch post milestone cannot start until p1m2 reaches 80%. One quiet day of work is enough.",
      },
    ],
    timeline_prediction: {
      headline: "On schedule to launch in 45 days",
      body:
        "At the current pace (1 milestone / 2 weeks), the project lands on time. Buffer is at +2 days.",
    },
    next_actions: [
      "Finish payment wiring (~4h)",
      "Draft the launch post copy (~1h)",
      "Pick 3 warm communities to seed",
    ],
  },
  "proj-bio-exam": {
    project_id: "proj-bio-exam",
    status_line: "In progress · healthy · 1 of 3 milestones remaining",
    generated_at: PROJECTS_FIXTURE_NOW,
    status_detail: [
      {
        headline: "Active-recall deck is your best lever",
        body:
          "Hours invested here convert to exam score most reliably.",
      },
    ],
    completed_recent: ["Outline chapter 1–8 in one note · 2 days ago"],
    current_blockers: [
      {
        headline: "Practice exam isn't scheduled",
        body:
          "A 3-hour timed exam 4 days out is the difference between B and A.",
        cta: { label: "Add practice exam", href: "/projects/proj-bio-exam?m=new" },
      },
    ],
    timeline_prediction: {
      headline: "On track · 11 days to exam day",
      body: "Memory + practice simulate the real-time behaviour your exam demands.",
    },
    next_actions: [
      "Finish flashcards today (~90 min)",
      "Schedule practice exam for 4 days before",
      "Sleep 8 hours the night before",
    ],
  },
  "proj-game-design": {
    project_id: "proj-game-design",
    status_line: "Paused · quiet for 14 days",
    generated_at: PROJECTS_FIXTURE_NOW,
    status_detail: [
      {
        headline: "A 25-minute sketch unlocks the project",
        body:
          "The paper prototype doesn't need 4 players; two people + a co-design sketch will do.",
      },
    ],
    completed_recent: ["Mechanics one-pager · 14 days ago"],
    current_blockers: [
      {
        headline: "No test session booked",
        body:
          "Find one friend for 20 minutes this Saturday.",
      },
    ],
    timeline_prediction: {
      headline: "Quiet lane — at your natural pace if you want it",
      body:
        "The project has flexible scope; set a soft deadline for the next sketch session to keep momentum.",
    },
    next_actions: [
      "Schedule a 25-minute sketch block",
      "Message one friend: card-game co-design",
      "Decide whether to archive or resume",
    ],
  },
  "proj-athens-trip": {
    project_id: "proj-athens-trip",
    status_line: "Planning · 2 milestones underway",
    generated_at: PROJECTS_FIXTURE_NOW,
    status_detail: [
      {
        headline: "Central stay confirmed — good move",
        body:
          "Locking the stay saved the trip from later-rate double-ups.",
      },
    ],
    completed_recent: ["Book flights + 1 central stay · 1 day ago"],
    current_blockers: [],
    timeline_prediction: {
      headline: "Healthy pace — 35 days until day-by-day is due",
      body: "An hour a week keeps the itinerary honest.",
    },
    next_actions: [
      "Outline 3 anchor meals per day",
      "Map two walking routes",
      "Pick one museum",
    ],
  },
  "proj-marathon-prep": {
    project_id: "proj-marathon-prep",
    status_line: "In progress · 2 of 3 milestones remaining",
    generated_at: PROJECTS_FIXTURE_NOW,
    status_detail: [
      {
        headline: "Strength block running on rhythm",
        body:
          "Two sessions a week, one mobility add-on. Recovery is the next lever.",
      },
    ],
    completed_recent: ["Hit week 8 of training plan · 3 days ago"],
    current_blockers: [],
    timeline_prediction: {
      headline: "On schedule · 30 days to race day",
      body:
        "The taper plan kicks in 10 days before race day. Trust the block.",
    },
    next_actions: [
      "Block a long run for Sunday",
      "Add the mobility session",
      "Hydrate today",
    ],
  },
  "proj-systems-thinking": {
    project_id: "proj-systems-thinking",
    status_line: "In progress · needs attention · quiet 12 days",
    generated_at: PROJECTS_FIXTURE_NOW,
    status_detail: [
      {
        headline: "Connection map is your fastest leverage",
        body:
          "A 30-minute sketch opens the next chapter.",
      },
    ],
    completed_recent: ["Read 2 chapters + reflection note · 12 days ago"],
    current_blockers: [
      {
        headline: "Long silence since last update",
        body:
          "Open the book tonight; one sentence counts.",
      },
    ],
    timeline_prediction: {
      headline: "Soft deadline in 60 days · flexible scope",
      body: "Set a steady day-of-week for the next 4 sessions.",
    },
    next_actions: [
      "Open chapter 3 tonight",
      "Sketch 3 connections (10 min)",
      "Save one synthesis line",
    ],
  },
};

// ──────────────────────────────────────────────────────────────────────────
// Per-project next actions
// ──────────────────────────────────────────────────────────────────────────

export const SAMPLE_NEXT_ACTIONS: Record<string, ProjectRecommendations> = {
  "proj-launch-saas": {
    project_id: "proj-launch-saas",
    generated_at: PROJECTS_FIXTURE_NOW,
    rationale_short:
      "Two dependent milestones and an upcoming deadline make payment wiring the top of the list.",
    recommendations: [
      {
        title: "Finish payment wiring",
        rationale: "The Stripe tier is the critical path for the public launch post.",
        href: "/projects/proj-launch-saas?m=p1m2",
        estimated_minutes: 240,
        window: "today",
      },
      {
        title: "Draft the launch post copy",
        rationale: "First draft will inform the landing-page changes.",
        href: "/projects/proj-launch-saas?m=new",
        estimated_minutes: 60,
        window: "this_week",
      },
      {
        title: "Pick 3 warm communities",
        rationale: "The post needs a distribution plan before the launch date.",
        href: "/projects/proj-launch-saas?m=p1m3",
        estimated_minutes: 30,
        window: "this_week",
      },
    ],
  },
  "proj-bio-exam": {
    project_id: "proj-bio-exam",
    generated_at: PROJECTS_FIXTURE_NOW,
    rationale_short: "Close the active-recall loop and book a timed practice exam.",
    recommendations: [
      {
        title: "Finish the active-recall deck",
        rationale: "60% complete; a 90-minute block closes it.",
        href: "/projects/proj-bio-exam?m=p2m2",
        estimated_minutes: 90,
        window: "today",
      },
      {
        title: "Schedule a timed practice exam",
        rationale: "4 days before the real exam is the optimal slot.",
        href: "/projects/proj-bio-exam?m=new",
        estimated_minutes: 30,
        window: "this_week",
      },
      {
        title: "Sleep 8 hours the night before",
        rationale: "Memory consolidation reviews are the highest-ROI rest move.",
        href: "/today?anchor=sleep",
        estimated_minutes: 0,
        window: "later",
      },
    ],
  },
  "proj-game-design": {
    project_id: "proj-game-design",
    generated_at: PROJECTS_FIXTURE_NOW,
    rationale_short: "One short session breaks the 14-day silence cleanly.",
    recommendations: [
      {
        title: "Schedule a 25-minute sketch block",
        rationale: "Even one card type moves the project out of pause.",
        href: "/projects/proj-game-design?m=p3m2",
        estimated_minutes: 25,
        window: "this_week",
      },
      {
        title: "Message one friend about co-design",
        rationale: "Two people beat four for the first paper test.",
        href: "/projects/proj-game-design?m=p3m2",
        estimated_minutes: 5,
        window: "today",
      },
      {
        title: "Decide: archive or resume",
        rationale: "Either move resolves the indecision.",
        href: "/projects/proj-game-design/settings",
        estimated_minutes: 5,
        window: "this_week",
      },
    ],
  },
  "proj-athens-trip": {
    project_id: "proj-athens-trip",
    generated_at: PROJECTS_FIXTURE_NOW,
    rationale_short: "Keep shaping without over-investing.",
    recommendations: [
      {
        title: "Outline 3 anchor meals per day",
        rationale: "Meals anchor the day; one sentence each is plenty.",
        href: "/projects/proj-athens-trip?m=p4m2",
        estimated_minutes: 30,
        window: "this_week",
      },
      {
        title: "Map two walking routes",
        rationale: "Confirms the central stay is well placed.",
        href: "/projects/proj-athens-trip?m=new",
        estimated_minutes: 15,
        window: "this_week",
      },
      {
        title: "Pick one museum",
        rationale: "Decision-friendly, low effort, sets the tone.",
        href: "/projects/proj-athens-trip?m=new",
        estimated_minutes: 5,
        window: "today",
      },
    ],
  },
  "proj-marathon-prep": {
    project_id: "proj-marathon-prep",
    generated_at: PROJECTS_FIXTURE_NOW,
    rationale_short: "Strength block + long run this week.",
    recommendations: [
      {
        title: "Block a long run for Sunday",
        rationale: "The 18-km long run is the anchor of week 9.",
        href: "/projects/proj-marathon-prep?m=p5m2",
        estimated_minutes: 120,
        window: "this_week",
      },
      {
        title: "Schedule the mobility session",
        rationale: "Mobility prevents the next-day drag.",
        href: "/projects/proj-marathon-prep?m=p5m2",
        estimated_minutes: 30,
        window: "this_week",
      },
      {
        title: "Hydrate today",
        rationale: "The cheapest performance gain available.",
        href: "/today?anchor=water",
        estimated_minutes: 0,
        window: "today",
      },
    ],
  },
  "proj-systems-thinking": {
    project_id: "proj-systems-thinking",
    generated_at: PROJECTS_FIXTURE_NOW,
    rationale_short: "Reopen the project with one short session.",
    recommendations: [
      {
        title: "Open chapter 3 tonight",
        rationale: "Even fifteen minutes counts.",
        href: "/projects/proj-systems-thinking?m=new",
        estimated_minutes: 15,
        window: "today",
      },
      {
        title: "Sketch 3 connections",
        rationale: "Moves the milestone from 40% to 70%.",
        href: "/projects/proj-systems-thinking?m=p6m2",
        estimated_minutes: 10,
        window: "this_week",
      },
      {
        title: "Save one synthesis line",
        rationale: "Anchors the chapter in the second-brain.",
        href: "/knowledge/new",
        estimated_minutes: 5,
        window: "this_week",
      },
    ],
  },
};

// ──────────────────────────────────────────────────────────────────────────
// Recommended view-state per project
// ──────────────────────────────────────────────────────────────────────────

export const SAMPLE_REC_VIEW_STATE: ProjectViewState[] = [
  {
    project_id: "proj-launch-saas",
    primary: "roadmap",
    fallback: "kanban",
    rationale:
      "Three linked milestones + a target date — Roadmap gives the cleanest shape for a 45-day arc; Kanban if you want task-style movement.",
  },
  {
    project_id: "proj-bio-exam",
    primary: "kanban",
    fallback: "list",
    rationale:
      "One in-progress milestone with side tasks reads cleaner as Kanban; List if you want a calmer weight.",
  },
  {
    project_id: "proj-game-design",
    primary: "list",
    fallback: "kanban",
    rationale:
      "Two pending milestones make List the calmest view while paused; switch to Kanban once a sketch session is booked.",
  },
  {
    project_id: "proj-athens-trip",
    primary: "list",
    fallback: "roadmap",
    rationale:
      "Short-project with bookings closed — List is the calmest; Roadmap if you want the calendar outline.",
  },
  {
    project_id: "proj-marathon-prep",
    primary: "roadmap",
    fallback: "kanban",
    rationale:
      "30-day race arc + strength sessions + weekly long runs reads cleanly as a Roadmap; Kanban for day-to-day moves.",
  },
  {
    project_id: "proj-systems-thinking",
    primary: "list",
    fallback: "kanban",
    rationale:
      "Two milestones with quiet cadence — List surfaces the open chapter without scroll pressure.",
  },
];

// ──────────────────────────────────────────────────────────────────────────
// Empty states
// ──────────────────────────────────────────────────────────────────────────

export const SAMPLE_EMPTY_STATES: Record<EmptyVariant, ProjectEmptyState> = {
  no_project: {
    variant: "no_project",
    headline: "Your biggest ideas start here",
    body: "Describe something meaningful — a startup, a study block, a trip, a habit — and Orovi will help you shape the journey.",
    primary_cta: { label: "Draft a project", href: "/projects/new" },
    secondary_cta: { label: "Browse templates", href: "/projects/templates" },
    projects_total: 0,
  },
  first_project: {
    variant: "first_project",
    headline: "One project drafted — let's give it shape",
    body: "Pick a template to scaffold milestones + tasks, or describe your own plan in a sentence.",
    primary_cta: { label: "Browse templates", href: "/projects/templates" },
    secondary_cta: { label: "Refine in chat", href: "/inbox/new" },
    projects_total: 1,
  },
  multi_project: {
    variant: "multi_project",
    headline: "Your workspace is taking shape",
    body: "Choose a project to dive in, or draft a new one.",
    primary_cta: { label: "New project", href: "/projects/new" },
    secondary_cta: { label: "Review all projects", href: "/projects" },
    projects_total: 3,
  },
};

// ──────────────────────────────────────────────────────────────────────────
// Preferences variants (4 sample variants for the settings card)
// ──────────────────────────────────────────────────────────────────────────

export const SAMPLE_PREF_VARIANTS: ProjectPreferences[] = [
  DEFAULT_PROJECT_PREFS,
  {
    enabled: false,
    weekly_summary_enabled: false,
    default_view: "list",
    ai_propose_from_nl: false,
    auto_group_journal: false,
  },
  {
    enabled: true,
    weekly_summary_enabled: false,
    default_view: "kanban",
    ai_propose_from_nl: true,
    auto_group_journal: true,
  },
  {
    enabled: true,
    weekly_summary_enabled: true,
    default_view: "roadmap",
    ai_propose_from_nl: false,
    auto_group_journal: true,
  },
];

// ──────────────────────────────────────────────────────────────────────────
// Template catalog (8 blueprints + custom placeholder)
// ──────────────────────────────────────────────────────────────────────────

export const TEMPLATE_CATALOG: Record<ProjectTemplateKind, ProjectTemplateBlueprint> = {
  startup_launch: {
    kind: "startup_launch",
    description: "Validate the narrative, wire payment, public-launch post.",
    default_kind: "business",
    milestones: [
      {
        title: "Validate the launch narrative",
        description: "Land the value-prop in two sentences with three target users.",
        target_offset_days: 14,
      },
      {
        title: "Wire payment + trial onboarding",
        description: "Stripe in trial mode, two pricing tiers, email sequence.",
        target_offset_days: 28,
      },
      {
        title: "Public launch post + 3 warm communities",
        description: "Ship landing page to Product Hunt, Indie Hackers, HN.",
        target_offset_days: 42,
      },
    ],
    tasks: [
      { title: "Outline landing page", estimated_minutes: 90, energy: "deep_focus" },
      { title: "Draft launch post copy", estimated_minutes: 60, energy: "deep_focus" },
      { title: "Schedule a user-research call", estimated_minutes: 30, energy: "light" },
    ],
    suggested_resources: ["Indie Hackers launch checklist", "YC essential reading list"],
  },
  study_plan: {
    kind: "study_plan",
    description: "Outline + active recall + timed practice exam.",
    default_kind: "school",
    milestones: [
      {
        title: "Outline the chapters",
        description: "Single note containing the chapter spine.",
        target_offset_days: 3,
      },
      {
        title: "Active-recall deck",
        description: "Anki or paper deck, full chapter coverage.",
        target_offset_days: 7,
      },
      {
        title: "Timed practice exam",
        description: "Simulates real exam pace + pressure.",
        target_offset_days: 11,
      },
    ],
    tasks: [
      { title: "Generate 30 flashcards", estimated_minutes: 90, energy: "deep_focus" },
      { title: "Mock the 3-hour exam", estimated_minutes: 180, energy: "deep_focus" },
      { title: "Review missed items", estimated_minutes: 60, energy: "light" },
    ],
    suggested_resources: ["Anki", "Quizlet", "Cornell note template"],
  },
  research_project: {
    kind: "research_project",
    description: "Question → literature → method → interview → writeup.",
    default_kind: "learning",
    milestones: [
      {
        title: "Research question",
        description: "One sentence, scoped tight.",
        target_offset_days: 7,
      },
      {
        title: "Annotated bibliography",
        description: "Ten sources, each with a one-line criticism.",
        target_offset_days: 21,
      },
      {
        title: "Final writeup",
        description: "Three pages + one diagram.",
        target_offset_days: 60,
      },
    ],
    tasks: [
      { title: "Draft the question", estimated_minutes: 60, energy: "deep_focus" },
      { title: "Source 10 papers", estimated_minutes: 120, energy: "admin" },
      { title: "Schedule one expert interview", estimated_minutes: 15, energy: "admin" },
    ],
    suggested_resources: ["Zotero", "Connected Papers", "Google Scholar"],
  },
  creative_project: {
    kind: "creative_project",
    description: "Inspiration capture + outline + early drafts + feedback loop.",
    default_kind: "creative",
    milestones: [
      {
        title: "Inspiration dump",
        description: "Twenty snippets, no curation.",
        target_offset_days: 4,
      },
      {
        title: "Outline",
        description: "Single page, half-page detail.",
        target_offset_days: 14,
      },
      {
        title: "First draft",
        description: "Done, not good.",
        target_offset_days: 35,
      },
    ],
    tasks: [
      { title: "Voice memo for 10 minutes", estimated_minutes: 10, energy: "light" },
      { title: "Block first-draft session", estimated_minutes: 90, energy: "deep_focus" },
      { title: "Find one critique partner", estimated_minutes: 30, energy: "admin" },
    ],
    suggested_resources: ["Hemingway quote generator", "Iain Banks' writing rules"],
  },
  habit_change: {
    kind: "habit_change",
    description: "Anchor the habit, register the wins, recover on misses.",
    default_kind: "health",
    milestones: [
      {
        title: "Anchor (week 1)",
        description: "Trigger + smallest possible version.",
        target_offset_days: 7,
      },
      {
        title: "Cadence (week 4)",
        description: "Reps without willpower.",
        target_offset_days: 28,
      },
      {
        title: "Plateau reset (week 8)",
        description: "A deliberate difficulty bump.",
        target_offset_days: 56,
      },
    ],
    tasks: [
      { title: "Pick the trigger", estimated_minutes: 5, energy: "light" },
      { title: "Lock the smallest version", estimated_minutes: 10, energy: "light" },
      { title: "Schedule the plateau reset", estimated_minutes: 10, energy: "admin" },
    ],
    suggested_resources: ["James Clear: Atomic Habits", "BJ Fogg: Tiny Habits"],
  },
  learning_roadmap: {
    kind: "learning_roadmap",
    description: "Two chapters + reflection + synthesis, repeated.",
    default_kind: "learning",
    milestones: [
      {
        title: "Read chapter 1 + reflection",
        description: "Two chapters per cadence.",
        target_offset_days: 7,
      },
      {
        title: "Connections map",
        description: "Sketch what links the chapter to other chapters.",
        target_offset_days: 14,
      },
      {
        title: "Synthesis note",
        description: "One paragraph per chapter, anchored in your second brain.",
        target_offset_days: 30,
      },
    ],
    tasks: [
      { title: "Open chapter 1 for 30 minutes", estimated_minutes: 30, energy: "deep_focus" },
      { title: "Sketch 3 connections", estimated_minutes: 10, energy: "light" },
      { title: "Write one synthesis line", estimated_minutes: 5, energy: "admin" },
    ],
    suggested_resources: ["Andy Matuschak: evergreen notes", "Tiago Forte: progressive summarization"],
  },
  trip_plan: {
    kind: "trip_plan",
    description: "Bookings → itinerary → day-by-day → day-of routine.",
    default_kind: "trip",
    milestones: [
      {
        title: "Book flights + central stay",
        description: "Avoid later-rate double-ups.",
        target_offset_days: 20,
      },
      {
        title: "Day-by-day itinerary",
        description: "Anchored meals + one anchor activity per day.",
        target_offset_days: 35,
      },
      {
        title: "Day-of routine",
        description: "What a good day looks like.",
        target_offset_days: 60,
      },
    ],
    tasks: [
      { title: "Outline 3 anchor meals per day", estimated_minutes: 30, energy: "light" },
      { title: "Pick one museum per day", estimated_minutes: 15, energy: "light" },
      { title: "Confirm walking routes", estimated_minutes: 25, energy: "admin" },
    ],
    suggested_resources: ["Rome2Rio", "Booking.com", "Google Maps Saved Places"],
  },
  personal_event: {
    kind: "personal_event",
    description: "Date, guest list, vibe, budget, day-of plan.",
    default_kind: "event",
    milestones: [
      {
        title: "Headcount + Date",
        description: "Final headcount and final date.",
        target_offset_days: 30,
      },
      {
        title: "Vibe + Budget",
        description: "One paragraph + one spreadsheet.",
        target_offset_days: 60,
      },
      {
        title: "Day-of run-sheet",
        description: "Hour-by-hour plan for you and any co-organizer.",
        target_offset_days: 7,
      },
    ],
    tasks: [
      { title: "Send invitations", estimated_minutes: 45, energy: "admin" },
      { title: "Confirm one anchor venue", estimated_minutes: 60, energy: "light" },
      { title: "Print + share run-sheet", estimated_minutes: 25, energy: "admin" },
    ],
    suggested_resources: ["Trello event-checklist", "Canva invitation templates"],
  },
  custom: {
    kind: "custom",
    description: "Start blank. Orovi will help you shape it as you go.",
    default_kind: "personal_growth",
    milestones: [],
    tasks: [
      { title: "Describe the project in one sentence", estimated_minutes: 5, energy: "light" },
    ],
    suggested_resources: [],
  },
};

// ──────────────────────────────────────────────────────────────────────────
// Helpers (label + fromNow + isFirstClassView)
// ──────────────────────────────────────────────────────────────────────────

export function windowLabel(opts: { days: number }): string {
  if (opts.days === PROJECTS_WEEK_DAYS) return "last 7 days";
  if (opts.days === 28) return "last 4 weeks";
  if (opts.days === 30) return "last 30 days";
  return `last ${opts.days} days`;
}

export function fromNow(
  iso: string,
  anchorIso: string = PROJECTS_FIXTURE_NOW,
): string {
  const days = daysAgo(iso, anchorIso);
  if (days === null) return "—";
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days === -1) return "tomorrow";
  if (days < 0) return `in ${Math.abs(days)} days`;
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30)} months ago`;
}

export function isFirstClassView(view: ProjectView): boolean {
  return (VIEWS_FIRST_CLASS as readonly ProjectView[]).includes(view);
}

export function isHealthBand(value: string): boolean {
  return (PROJECT_HEALTH_BANDS as readonly string[]).includes(value);
}

export function isProjectView(value: string): boolean {
  return (PROJECT_VIEWS as readonly string[]).includes(value);
}

export function isInsightDimension(value: string): boolean {
  return (PROJECT_INSIGHT_DIMENSIONS as readonly string[]).includes(value);
}

export function isTemplateKind(value: string): value is ProjectTemplateKind {
  return (PROJECT_TEMPLATES as readonly string[]).includes(value);
}

export function countProjects(projs: Project[]): number {
  return projs.length;
}

export function activeProjects(projs: Project[]): Project[] {
  return projs.filter((p) => p.status === "in_progress" || p.status === "planning");
}

export function pausedProjects(projs: Project[]): Project[] {
  return projs.filter((p) => p.status === "paused");
}

export function completedProjects(projs: Project[]): Project[] {
  return projs.filter((p) => p.status === "completed");
}

export function projectsByHealth(
  projs: Project[],
  health: Record<string, ProjectHealth>,
): {
  healthy: Project[];
  needs_attention: Project[];
  at_risk: Project[];
} {
  const bucket = { healthy: [], needs_attention: [], at_risk: [] } as {
    healthy: Project[];
    needs_attention: Project[];
    at_risk: Project[];
  };
  for (const proj of projs) {
    const h = health[proj.id];
    if (!h) continue;
    bucket[h.band].push(proj);
  }
  return bucket;
}

// ──────────────────────────────────────────────────────────────────────────
// Internal placeholder exports (treated as test wiring only)
// ──────────────────────────────────────────────────────────────────────────

// Reach-throughs that are referenced by tests but don't pollute the
// public surface (legacy placeholders kept stable so the fixture file
// remains compile-clean even after external source shuffle).
export const __projects_fixtures = {
  PROJECTS_FIXTURE_NOW,
  PROJECTS_WEEK_MS,
  PROJECTS_PRIVACY_STATEMENT,
  SAMPLE_PROJECTS,
  SAMPLE_INSIGHTS,
  SAMPLE_HEALTH,
  SAMPLE_SUMMARY,
  SAMPLE_NEXT_ACTIONS,
  SAMPLE_REC_VIEW_STATE,
  SAMPLE_EMPTY_STATES,
  SAMPLE_PREF_VARIANTS,
  TEMPLATE_CATALOG,
};
