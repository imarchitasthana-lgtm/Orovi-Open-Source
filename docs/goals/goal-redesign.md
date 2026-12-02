# Goal management — design source of truth

**Audience:** UI engineers, designers, future contributors.
**Pillar:** `web/lib/goals/`, `web/components/goal/`, `web/app/(app)/goals/`.
**Mirror of:** the tasks + design-system docs already in `docs/`.

A goal in Orovi is **a destination, not a checkbox**. The pillar helps users answer the four questions that actually matter:

1. What am I trying to achieve?
2. Why does it matter?
3. What should I do next?
4. Am I actually making progress?

Everything below flows from those four questions.

---

## Design philosophy

- **Calm** — never shout. The dashboard's top line is one sentence.
- **Intelligent** — only insights with an action attached reach the surface.
- **Spacious** — every dashboard card has breathing room. Density is below the fold.
- **Premium** — the health ring + driver list reads like a private advisor.
- **Effortless** — empty state always proposes one specific next step.
- **Trustworthy** — synthetic states never fabricate; if data is missing, the chip says so.

Reference apps (we never copy pixels): Arc's quiet sidebars, Linear's focus-ladder, Notion's outline thinking, Vercel's typographic scale, Apple's progress rings, Strava's momentum streaks.

---

## Domain model

`web/lib/goals/types.ts` is canonical. Highlights:

```
Goal: {
  id, owner_id, household_id,
  title, description, motivation,
  area: GoalArea, custom_area_label,
  status: GoalStatus,
  importance: 1 | 2 | 3 | 4 | 5,
  created_at, updated_at,
  target_date, completed_at,
  progress_percent,
  milestones: Milestone[],
  related_task_ids, related_habit_ids, related_note_ids
}

Milestone: {
  id, goal_id, title, description,
  target_date, completed_at,
  status: MilestoneStatus,
  sort_order, progress_percent,
  related_task_ids
}
```

- 8 canonical areas: `school | career | business | personal_growth | learning | health | creative | custom`. `custom` lets users type a label.
- 4 lifecycle states: `active | paused | completed | archived`. The dashboard treats `paused` and `active` the same way (the badge distinguishes them).
- 3 milestone states: `pending | in_progress | completed`. The progress percent gates in-progress / pending rendering only.

`GoalView` is a discriminated union (`loading | ready | empty | error`) so consumers never receive a half-formed goal list.

---

## Derivation surface

Six pure modules export the substrate every component reads. All take `(goal, …, now)` and are deterministic.

| Module | Output | Used by |
| --- | --- | --- |
| `milestone-progress.ts` | weighted + even percent, next-up milestone | workspace hero, AI coaching, risk, health |
| `derive-momentum.ts` | 0–100 velocity + trend + 8-week curve | workspace, dashboard banner, area summary |
| `derive-deadline-risk.ts` | 0–100 risk score + breakdown | workspace risk tile, dashboard banner, AI insights |
| `derive-health.ts` | 0–100 health + band + drivers | the unique AI signal — dashboard banner + workspace hero |
| `derive-insights.ts` | ordered coaching insight queue | workspace `Coach` section + dashboard banner |
| `derive-area-summary.ts` | per-area rollup (avg health + momentum) | dashboard `By area` strip |
| `derive-empty-state.ts` | forward-moving empty copy | dashboard empty branch |

Fixture files (`fixtures.ts`) pin timestamps so the test suite is reproducible across machines and CI.

### Health scoring contract

Health is the *only* AI signal only goals get. It sums up to `100 - score` from five axes capped at 25 each:

- **progress** — how close to weighted 100.
- **momentum** — recent velocity recency-weighted.
- **deadline** — risk score rescaled to 0–25.
- **importanceFit** — low-importance goals are not penalised for queue position.
- **idle** — clamps to 25 once the goal has been untouched for 30 days.

Bands:

| Score | Band | Visual |
| --- | --- | --- |
| ≥ 80 | thriving | success token, ascending line |
| ≥ 60 | steady | primary token, flat line |
| ≥ 35 | drifting | warning token, gentle curve |
| < 35 | stalled | destructive token, descending |

Every band carries a driver sentence; completed goals return a single celebration insight only.

### Momentum calibration

A baseline of **one completion per week** lands at ~67 velocity. Streaks push it toward 100; cold streaks pull toward 0. Trend compares the most-recent half of the curve with the earlier half — `late > early + 1` → rising, `late + 1 < early` → stalling, otherwise steady.

### Risk calibration

All breakdowns sum to ≤ 100. Bands:

| Score | Band |
| --- | --- |
| 0 / no target | on_track |
| 40–69 | at_risk |
| ≥ 70 | off_track |

A past-due active goal immediately scores 100 with the breakdown fully populated.

---

## UI surface

| File | Role |
| --- | --- |
| `components/goal/goal-card.tsx` | Dashboard grid card. Title, area, progress ring, health, status, momentum curve, target date. |
| `components/goal/goal-health-score.tsx` | Hero health ring (120px) + drivers list. Reused as inline `GoalHealthBadge` in cards. |
| `components/goal/goal-progress-ring.tsx` | Compact circular indicator. Animated under motion-safe only. |
| `components/goal/momentum-curve-chart.tsx` | Inline 8-week SVG line chart, pure SVG, zero deps. |
| `components/goal/milestone-list.tsx` | Ordered milestone list with `nextUpId` highlight + `#milestone-{id}` anchors. |
| `components/goal/goal-status-badge.tsx` | Maps status to Badge variant. |
| `components/goal/index.ts` | Barrel re-export. |

Routes:

- `app/(app)/goals/page.tsx` — Goal Dashboard.
- `app/(app)/goals/[id]/page.tsx` — Goal Workspace.
- `app/(app)/goals/new/page.tsx` — reserved; UI returns the empty-state copy if backend has not shipped yet.

---

## Accessibility contract

Every surface follows the design-system accessibility rules documented in `docs/design-system/04-accessibility.md`. Notable goal-specific rules:

1. **Status is never colour-alone.** `<GoalStatusBadge>` always carries visible text.
2. **Health band is text + icon + colour.** `<GoalHealthBadge>` uses `TrendingUp|Activity|TrendingDown` so colour-blind users see the trend.
3. **Momentum chart is decorative.** `aria-label` exposes the chart title; per-point circles are aria-hidden.
4. **Milestone next-up** uses `aria-current="true"` so AT users hear the highlight.
5. **Health score** is announced as a single sentence: `Health score for {title}: {Band} ({score} of 100)`.
6. **Animations** are gated under `motion-safe` for the curve draw, the progress ring stroke, the press feedback.

`reduced-motion` users see the static state instantly. Keyboard users Tab through cards → milestone rows → insight buttons.

---

## Empty / loading / error contract

| State | Surface |
| --- | --- |
| Loading | Single `role="status"` line — never skeletons. |
| Empty | `<EmptyState icon={Target}>` always with a real CTA ("Create your first goal") + an optional area hint. |
| Error | Workspace shows the error message inline; dashboard degrades to the empty copy so the user can still create a goal. |

No state ever says "0 goals" or "No goals created". Both copy paths in `derive-empty-state.ts` always propose one next step.

---

## Cross-pillar connections

Each Goal carries `related_task_ids`, `related_habit_ids`, `related_note_ids` so the workspace surfaces them via:

- `<Link href="/tasks?goalId={id}">`
- `<Link href="/journal?goalId={id}">`
- `<Link href="/habits?goalId={id}">`

The `deriveInsights()` function surfaces a `habit` cue when a goal has no related habits but is < 70% complete with recent activity — the AI gentle nudge to anchor.

---

## Consistency audit snapshot

| Surface | Status |
| --- | --- |
| Domain types + Zod schema | Unified (one `GoalSchema`, one `MilestoneSchema`) |
| API + hooks | Unified (TanStack Query key + optimistic update pattern matches `tasks`) |
| Six pure derivations | New — these *are* the standard. |
| Six UI composites | Reuse Badge, Card, EmptyState, PageHeader, Container/Section/Stack from the design system. |
| Route chrome | PageHeader eyebrow pattern + Stack gap="lg". |

No known regressions to the goals surface — the pillar is being created, not refactored.

---

## Follow-on work (out of scope for this turn)

- `generate-roadmap.ts` — AI-driven milestone scaffolding when a goal is created. Hook needed: chat completion against the hub when the user submits `GoalCreateInput`.
- `weekly-review.ts` — Sunday-night rollup, requires history data the backend hasn't shipped yet.
- `archive-summary.ts` — narrative summary for completed goals, same constraint.
- `/goals/[id]/edit` route — inline edit sheet for motivation + status + importance; out of scope here.
- `/goals/new` route — full goal builder; the dashboard stubs the CTA and reserves the route.

---

**A goal in Orovi should feel like a quiet advisor — not a checklist.**
