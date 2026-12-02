# Projects / Life Workspace — design source of truth

Orovi's 9th cross-cutting pillar. A workspace for any meaningful effort: building a startup, studying for exams, learning a skill, creating a game, planning a trip, personal improvement, creative work. **Not corporate PM.** No backend dependency; the derivers are pure, deterministic, and pinned to `PROJECTS_FIXTURE_NOW = 2026-08-13T09:00:00Z`.

## Contract

| Term | Value |
| --- | --- |
| Project statuses | `planning` · `in_progress` · `paused` · `completed` · `archived` (closed set) |
| Project kinds | `school` · `career` · `business` · `personal_growth` · `learning` · `health` · `creative` · `custom` · `trip` · `event` (closed set) |
| Health bands | `healthy` · `needs_attention` · `at_risk` (plain, no judgment language) |
| First-class views | `list` · `kanban` · `roadmap` (always in tab strip) |
| Secondary views | `timeline` · `calendar` · `mind_map` (under "More views") |
| Templates | 8 blueprints + `custom` (closed set; startup_launch/study_plan/research_project/creative_project/habit_change/learning_roadmap/trip_plan/personal_event) |
| Members (reserved) | `owner` · `editor` · `viewer` (UI not yet consuming) |
| Activities (reserved) | `create` · `edit` · `comment` · `view` (UI not yet consuming) |
| Privacy | "Orovi never compares your project to anyone else's." (frozen constant) |

## Why no Intent axis

Intent is the natural question "what is this for?" — and `kind` already answers it. Status answers "where is it?". Keeping the matrix at **5 × 10 = 50 cells** keeps the workspace manageable; one axis extra would explode the matrix without adding clarity.

## Why no Goal Milestones reuse

Goals carry **Outcomes** (results). Projects carry **Deliverables** (outputs). Mixing them leads to "I can't plan a vacation because I need a goal first." Projects own their own `ProjectMilestone[]` list — distinct from `Goal.milestones[]`.

## Health bands + axis math

- `score = 100 − (progress + momentum + deadline + idle)`  (each bounded to 0–25)
- `band = healthy (≥80) · needs_attention (≥50) · at_risk (<50)`
- importance > 4 amplifies only when idle/momentum is high — low-importance pet projects never get punished for being quiet.

## View selection rationale

- `user_override` → use override as primary, fallback is `list`
- paused → `list` (calm), `kanban` fallback
- ≥3 milestones OR any linked goal → `roadmap`, `kanban` fallback
- ≥2 tasks/milestone → `kanban`, `list` fallback
- otherwise → `list`, `roadmap` fallback

## AI Project Manager

The PM consumes pre-aggregated INPUTS, never imports other derivers. Top-3 `ProjectRecommendation`s are picked by a deterministic cascade:

1. If status=in_progress + next milestone exists → focus on the milestone.
2. If health=at_risk → "restore momentum".
3. If status=paused → "resume or archive".
4. If status=planning + importance≥3 → "ship the first small deliverable".
5. Otherwise → friendly micro-task.

Every recommendation carries an estimated minute count + a window chip ("Today" / "This week" / "Later") so the user can prioritise instantly.

## Templates

Each blueprint ships with milestones + starter tasks + suggested resources. The user can apply a template via `/projects/new?template=…`; the `AppliedProjectTemplate` carries the title suggestion + motivation prompt + milestones + tasks. The motivation prompt drives the AI follow-up question.

## Pinned calendar

`PROJECTS_FIXTURE_NOW = 2026-08-13T09:00:00.000Z` (Thursday morning). 3 days after the analytics layer's anchor; gives "needs attention" / "at risk" signals time to trip before the weekend.

## Composition contract

- Inputs to derivers never include references to other derivers.
- All view models are deterministic, pure-functional.
- Color is paired with text on every chip — never color-alone.
- Privacy phrase surfaces verbatim in the workspace chrome and settings card.

## Routes

| Route | Surface |
| --- | --- |
| `/projects` | Home — grid of projects by health band, plus insight strip |
| `/projects/new` | NL input + templates grid |
| `/projects/templates` | Full template gallery |
| `/projects/[id]` | Workspace with view tab strip + AI PM recommendations + summary + insights |
| `/projects/[id]/settings` | Per-project settings (status, importance, default view) |

## Privacy

- The privacy disclosure lives in `PROJECTS_PRIVACY_STATEMENT` and appears verbatim in the workspace chrome + settings card.
- Reserved `ProjectMemberRole` / `ProjectActivity` types are reserved for future collaboration without affecting v1 consumers.
- `Project` data shape keeps `custom_kind_label` so users can pick categories the canonical 10 don't cover.

## Empty states

| Variant | condition | Headline | Body |
| --- | --- | --- | --- |
| `no_project` | `projects_total ≤ 0` | "Your biggest ideas start here" | "Describe any meaningful effort in one sentence — Orovi shapes the rest." |
| `first_project` | `projects_total === 1` | "One project drafted — let's give it shape" | "A first deliverable is the fastest move out of planning." |
| `multi_project` | `projects_total ≥ 2` | "Your workspace is taking shape" | "Workspace is taking shape — pick a project to dive in." |

## Components

`web/components/projects/` ships 13 composites + a barrel:

- `project-shell` — page chrome
- `project-card` / `project-cover` — list + hero
- `project-health-badge` — chip + driver
- `project-milestone-row` / `project-kanban-board` / `project-timeline-strip` / `project-milestone-map` — view body
- `project-insight-strip` — ordered insights with dimension filters
- `project-summary-card` — composer-style sections
- `project-recommendations-card` — top-3 next actions
- `project-templates-card` — gallery cell
- `project-empty` — empty state wrapper

## Deriver budget

8 pure derivers: `derive-project-health`, `derive-milestone-status`, `derive-project-insights`, `derive-project-summaries`, `derive-next-actions`, `derive-templates`, `derive-empty-state`, `derive-view-state`. Each deriver has a typed Input contract consumed by the route layer; no deriver imports any other deriver's public API.

## Extension checklist

- Adding a status: enum, `STATUS_LABEL`, `bandFor` consequence in derivers, optional milestone rollup cases.
- Adding a kind: enum, `KIND_LABEL`, default-template mapping.
- Adding a template: `TEMPLATE_CATALOG` entry, label, motivation prompt switch.
- Adding a view: enum, label, `fallbackFor` mapping, consider whether to promote first-class.

## Risk register

| Risk | Mitigation |
| --- | --- |
| AI context overflow on heavy projects | Derivers consume bounded, pre-aggregated top-k inputs; never raw history. |
| Kanban optimistic-UI desync | A single hook owns mutations; this v1 ships static rendering + status for now. |
| Project milestones confused with Goal milestones | UI copy distinguishes "Deliverables" (projects) from "Outcomes" (goals). |
