# Calendar system — design source of truth

**Audience:** UI engineers, designers, future contributors.
**Pillar:** `web/lib/calendar/`, `web/components/calendar/`, `web/app/(app)/calendar/`.
**Mirror of:** the journal + goals + knowledge docs in `docs/`.

The calendar surface is **an intelligent time management system**, not a place where users store events. The intelligence layer shipped in this turn upgrades the day-grid rendering so every visit to `/calendar` answers four questions in a glance:

1. What should I do right now?
2. Where is my time going?
3. Do I have enough time for my goals?
4. What should move?

---

## Design philosophy

A calendar in Orovi should never feel like a generic grid. The system owns two principles, every session:

- **Time is finite.** Surface overload before it slams the user.
- **Forward-moving, never retrospective.** Empty states always propose one specific next step; insights lead with an action.

The dashboard composites this turn ship **above** the existing 7-day grid so a returning user sees both views: the new intelligent layer (focus + allocation + insights + load + conflicts) sits on top, and the original by-day cards remain at the bottom for users who still want the literal grid.

---

## Domain model

`web/lib/calendar/types.ts` is canonical for the intelligence layer.

| Type | Role |
| --- | --- |
| `CalendarEvent` | The upstream `CalendarEvent` from `lib/api/calendar.ts` — Zod-validated, unchanged. |
| `CalendarEventKindValue` | Re-declared locally from the upstream Zod enum so consumers pattern-match without an API import. |
| `CALENDAR_KIND_LABEL` | Friendly names per kind: `meeting | class | school_work | appointment | personal | reminder | blocked`. |
| `REACTIVE_KINDS` | `meeting | appointment` — sorts the day toward reaction. |
| `FOCUS_KINDS` | `blocked | school_work` — protects time for the user's actual work. |
| `PERSONAL_KINDS` | `personal | reminder | class` — neither reactive nor focus. |
| `TimeAllocation` | Bucketed minutes + 0–100 percentages (focus / reactive / personal / other). |
| `FocusRecommendation` | The single forward-moving "what should I do right now?" answer with a CTA. |
| `DayLoad` | Per-day rollup: total / reactive / focused, plus overload/productive/reactive_heavy flags. |
| `DeadlineLoadView` | 7-day rollup with busiest day + reactive/focus share. |
| `CalendarConflict` | Overlapping event pair with the AI's "what should move?" recommendation. |
| `CalendarInsight` | Coach-strip payload: severity / category / headline / body / optional CTA. |
| `CalendarHomeView` | Discriminated union for loading / ready / empty / error branches. |
| `CalendarEmptyState` | The 4-variant composer for the dashboard's empty case. |

The upstream `CalendarEvent` shape is unchanged. The deriver pipeline just produces a richer view-model on top.

---

## Derivation surface (the calendar's "brain")

Six pure modules consume the calendar event stream and return deterministic value-objects.

| Module | Output |
| --- | --- |
| `derive-time-allocation.ts` | Bucketed minutes + 0–100 percentages; sums event durations by kind. |
| `derive-focus-recommendation.ts` | The first 90-min gap in the next 3 working days, or tomorrow morning fallback. |
| `derive-deadline-load.ts` | 7-DayLoad rollup with overloaded (>8h total or >4h reactive) + productive (≥90 min focus + ≤4h reactive) + reactive_heavy (reactive > focused). |
| `derive-conflicts.ts` | Overlapping pairs with priority-driven "what should move?" recommendation. |
| `derive-calendar-insights.ts` | Ordered coach cues (overloaded / reactive / focus / allocation / pattern). |
| `derive-empty-state.ts` | 4 forward-moving variants covering everyone from "calendar virgin" to "in rhythm". |

### Calibration anchors

| Rule | Anchor | Effect |
| --- | --- | --- |
| Focus threshold | ≥90 min in a day | Day is `is_productive = true` when reactive ≤ 4h. |
| Reactive capacity | ≤4h of meetings + appointments | Above this the day is `is_overloaded`. |
| Day capacity | ≤8h total scheduled | Above this the day is `is_overloaded`. |
| Reactive heavy | reactive > focused | Day is `is_reactive_heavy = true`. |
| Reactive-heavy weeks | ≥3 days reactive-heavy | Pattern insight advisories surfaced. |
| Pattern: busiest | ≥4h scheduled | Busiest-day insight surfaces its ISO date. |
| Focus recommendation | 90-min gap, working-day 08:00–18:00 | Falls back to tomorrow morning 08:00 if no clean gap. |
| Conflict priority | `meeting > school_work > appointment > class > blocked > personal > reminder` | Lower-priority event gets the "move me" recommendation. |

Every stress case above is covered by the unit tests in `tests/lib/calendar/`.

### Conflict-resolution details

For each unordered pair of events, `findConflicts` returns a `CalendarConflict`:

- Pair id is `conflict-${minId}-${maxId}` so input order is irrelevant.
- `primary` is the higher-priority side (deterministic when equal).
- `recommended_to_move` is the lower-priority side.
- `reason` is a single sentence that names the loser so the user can act.

`suggestReschedule(events, conflictId)` is a convenience wrapper that returns just the nominated event so a future UI can deep-link to a reschedule flow.

### Time-allocation details

`deriveTimeAllocation(events, now)`:

- Filters to events ending within the last 7 days (so demos with stale data don't bloat the chart).
- Sums by kind into the four non-overlapping buckets.
- Percentages are rounded to 0.1 to avoid drift.

---

## UI surface

| File | Role |
| --- | --- |
| `components/calendar/time-allocation-chart.tsx` | Stacked horizontal bar + legend of bucket minutes / share. |
| `components/calendar/focus-recommendation-card.tsx` | Single forward-moving card with the next 90-min slot. |
| `components/calendar/conflicts-panel.tsx` | Conflict pairs with the AI's move recommendation. |
| `components/calendar/calendar-insights-strip.tsx` | The dashboard's coach strip — hero card + 3-up grid. |
| `components/calendar/load-strip.tsx` | 7-day per-day rollup as a clearly labeled grid. |
| `components/calendar/calendar-dashboard.tsx` | Composes the four primary cards inside an EmptyState wrapper. |
| `components/calendar/calendar-intelligence-view.tsx` | `"use client"` wrapper that runs the deriver pipeline and renders the dashboard. |
| `components/calendar/index.ts` | Barrel re-export. |

### Routes

- `/calendar` — existing server component (`metadata = "Calendar · Orovi"`); now composed with `<CalendarIntelligenceView>` between the page header and the by-day grid.
- `/calendar/new` — **NEW stub** this turn; calm coming-soon `EmptyState` so the empty-state CTAs in the today's-events rail never 404. Full NL-create flow ships in a follow-on.
- `/calendar/focus` — **NEW stub** this turn; calm coming-soon `EmptyState` so the focus-recommendation CTA never 404s. Full focus-session composer ships in a follow-on.

The dashboard reads as:

```
PageHeader
CalendarIntelligenceView (new in this turn)
  FocusRecommendationCard | TimeAllocationChart
  CalendarInsightsStrip
  ConflictsPanel (when present)
  LoadStrip (7-day grid)
By-day grid (preserved from the existing server stub)
```

---

## Accessibility

| Surface | Contract |
| --- | --- |
| Time allocation chart | `role="img"` on the bar with `aria-label` summarising segments + a labelled legend with icon + text + colour. |
| Focus recommendation | Card with hero text + CTA always keyboard-reachable. |
| Insights strip | Section `aria-label="Calendar insights"`; severity badge carries icon + label + colour. |
| Conflicts panel | Each conflict is an `<article>` with a font-mono time band, primary + overlap titles, kind badges, and the recommended-to-move reason. |
| Load strip | `<ul role="list" aria-label="Per-day load">` with 7 day cards each carrying focus + reactive minute breakdown. |
| EmptyState primitive | `role="status"` + `aria-live="polite"`; icon `aria-hidden="true"`. |
| Motion-safe patterns | All hover + entrance animations use `motion-safe:` prefixes only; reduced-motion users see static states. |

---

## Empty / loading / error contract

| State | Surface |
| --- | --- |
| Loading | Reserved for `use-calendar` landing; would render the existing day grid. |
| Error | Reserved; would render a `Card` with `role="alert"` + Retry. |
| Empty | `<CalendarDashboard>` short-circuits to `<EmptyState>` driven by `deriveCalendarEmptyState` (4 forward-moving variants). |
| Ready | The full intelligence dashboard + by-day grid. |

No state ever says "No events." All empty copy is forward-moving and proposes one specific next step (create-first-event / block-90-minutes / review-conflicts).

---

## Multi-calendar + privacy contract

The upstream `CalendarEvent.source` enum (`local | google | apple | external`) is already wired by the API contract. This turn does **not** ship a multi-calendar management UI because:

- Each event already carries `source` so per-source filtering is a follow-on.
- A colour-coded per-source rendering would require user-chosen colours and conflict with the Orovi Design System's calm palette.
- Color-coding by `kind` (the existing stub default) is preserved in the new components.

Privacy stays local-by-default in the same way the journal + knowledge pillars do. When the backend hub ships the dashboard already handles the data through `listEvents(...)`; no privacy-specific UI was added in this turn. The follow-on privacy controls surface lives at `/calendar/settings` once the auth-bridge is wired.

---

## Calibration constants (the user-facing rules baked into the derivers)

| Constant | Value | Effect |
| --- | --- | --- |
| `TARGET_MINUTES` | 90 | The recommended focus session length. |
| `LOOKAHEAD_DAYS` (focus) | 3 | Forward-scan window for clean gaps. |
| `REACTIVE_CAPACITY_MIN` | 4h | Above this the day is overloaded. |
| `DAY_CAPACITY_MIN` | 8h | Above this the day is overloaded. |
| `FOCUS_THRESHOLD_MIN` | 90 | Minimum focus minutes for a productive day. |
| `LOOKAHEAD_DAYS` (load) | 7 | The visible week. |
| `FE_BLOCK_MIN_MINUTES` | 30 | Above this, a `blocked` event counts as a real focus block. |
| `WORKING_DAY_START_HOUR` | 8 | Earliest focus-block slot considered. |
| `WORKING_DAY_END_HOUR` | 18 | Latest focus-block slot considered. |
| `REACTIVE_HEAVY_PCT` | 50% | Above this the week is "mostly reactive". |
| `FOCUS_HEALTHY_PCT` | 25% | Above this the week is "healthy focus". |
| `LIGHT_WEEK_MINUTES` | 4h | Below this an info "light week" insight surfaces. |

---

## Consistency audit snapshot

| Surface | Status |
| --- | --- |
| Domain types | `web/lib/calendar/types.ts` exported via `@/lib/calendar`. Upstream `CalendarEvent` unchanged. |
| Pure derivations | New — these are the standard. |
| Composites | Reuse `Badge`, `Button`, `Card`, `CardHeader/CardTitle/CardContent`, `EmptyState`, `PageHeader` from the design system. |
| Visual restraint | All animations motion-safe colour/opacity only. |
| Server + client | The page remains a server component (preserves `metadata`); `<CalendarIntelligenceView>` is `"use client"` and runs the deriver pipeline on the events passed down. |

No regressions to the existing by-day rendering.

---

## Cuts (deferred to follow-on work)

| Spec item | Status | Why |
| --- | --- | --- |
| Natural-language create (`/calendar/new`) | Deferred — stub in this turn | AI extraction endpoint not in scope for v1. Stub renders calm `EmptyState`. |
| Focus session composer (`/calendar/focus`) | Deferred — stub in this turn | Retreat-mode UI + timer + ambient rules are a multi-component surface. Stub renders calm `EmptyState`. |
| Drag and drop | Deferred | Multi-touch client state with optimistic updates. Backend conflict-resolution runbook not yet shipped. |
| Multiple calendars management UI | Deferred | `source` enum is wired server-side; the management surface ships once the auth bridge lands. |
| Weekly Planning coach | Deferred | Backend-bound (server needs history). The `deriveDeadlineLoad` + `deriveCalendarInsights` outputs are wire-ready. |
| Per-source calendar colours | Deferred | Orovi Design System prefers calm-palette colour-by-kind for now; per-source colour picker ships with the multi-calendar surface. |
| All-day event overflow handling | Deferred | Visual concern; current grid scroll already accommodates a small number of all-day events. |
| AI NL date parsing | Deferred | Server-bound (`nl-calendar-create.ts`); today's dashboard derives dates exclusively from ISO timestamps. |

---

## Follow-on work

- **Server-side intelligence** — once the hub endpoint ships, swap `listEvents({from, to})` for a TanStack Query hook and use the loading + error branches of `CalendarHomeView`.
- **Cross-pillar coach** — merge the calendar insights with the journal + goals + task insights into one consistent `<CoachStrip>` so users learn to recognise the AI's voice across pillars.
- **Time-blocking recommendations as tasks** — when the AI nominates a 90-min slot, push it into the user's tasks dashboard as a "deep work" task with a calendar block key; completing the task logs the time-allocation against a goal.
- **Multi-source fusion** — derive per-source allocation (Google vs Apple vs Local) once the auth bridge lands; the labels + bare structure already map to the `kind` enum.
- **Weekly letter** — consolidate Sunday's calendar insights with the journal's "Weekly Letter" surface into one end-of-week recap.

---

**A calendar in Orovi should feel like a quiet chief of staff who has read every minute you have.**
