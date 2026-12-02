# Orovi Focus — Design Source of Truth

The Focus pillar is Orovi's **10th meta-layer**: a "premium deep work" environment that composes from five prior pillars (tasks, projects, calendar, analytics, journal) and gives users a quiet space to enter deep work, park distractions, and notice personal growth over time.

This document is the **locked design contract**. Code that violates it should be rewritten, not the other way around.

---

## 1. Philosophy

**Focus is not about counting minutes. Focus is about doing meaningful work without distraction.**

The pillar answers four questions:

1. *What am I working on?*
2. *Why does this matter?*
3. *How long should I focus?*
4. *What progress did I make?*

It is **not**:

- A Pomodoro timer (counting is not the goal).
- A traditional focus block scheduler (the calendar pillar already does that).
- A streak-pressure growth-hacker tracker (we ship density / peak / rhythm — not 🔥 numbers).
- A live AI agent that interrupts; the AI sidekick is opt-in, never pulls attention away.

---

## 2. Architecture

### Composition graph: bundling

The Focus pillar follows the **`FocusSessionInputs` bundle** pattern (`@/lib/focus/types`):

```ts
interface FocusSessionInputs {
  activeTasks: TaskLite[];
  calendarContext: CalendarEventLite[];
  recentScores: PersonalScoreLite[];
  pinnedProject: ProjectLite | null;
  recentSessions: FocusSession[];
}
```

Derivers consume this typed bundle and NEVER import from sibling lib folders. This eliminates cross-pillar circular imports and makes the active session perfectly deterministic — `derivers in web/lib/focus/*` are pure functions.

The active session freezes the plan at `planning` time. Mid-session recomputations never happen.

### Five-state machine

The session moves through exactly five states (`FOCUS_SESSION_STATES`):

| State        | Meaning                                                              |
| ------------ | -------------------------------------------------------------------- |
| `planning`   | Intake form open; user picks task + mode + duration + ambient        |
| `active`     | Timer running, ambient canvas active, distraction sheet armed        |
| `paused`     | User halted timer; UI unblurred, ambient canvas retains              |
| `reflecting` | Session ended; completion card open                                  |
| `completed`  | Saved; analytics + history updated                                   |

`abandoned` and `starting` were both rejected — the latter is a CSS transition, the former is just `delete(currentSession)`.

### File plan

```
web/
├── lib/focus/
│   ├── types.ts                    # closed sets + interfaces
│   ├── constants.ts                # public-facing token-like constants
│   ├── empty-copy.ts               # FocusEmptyState[] copy table
│   ├── fixtures.ts                 # deterministic sample data
│   ├── derive-empty-state.ts       # focus empty-state picker (4 variants)
│   ├── derive-recommendation.ts    # task + slot + duration + mode bundle
│   ├── derive-session-preview.ts   # plan + estimate + quality band
│   ├── derive-session-quality.ts   # post-session quality report
│   ├── derive-focus-insights.ts    # 6 closed-set category insights
│   ├── derive-focus-streak.ts      # non-addictive density/peak/rhythm
│   └── index.ts                    # public barrel
├── components/focus/
│   ├── focus-hero.tsx              # home primary card
│   ├── focus-insights-strip.tsx    # 6-category insight cards row
│   ├── focus-empty-state.tsx       # 4-variant empty state
│   ├── session-intake-form.tsx     # intake form (task / mode / duration / ambient)
│   ├── mode-selector.tsx           # 5-mode radio-card set
│   ├── active-timer.tsx            # big timer display + pause/resume/extend/end
│   ├── ambient-canvas.tsx          # library / forest / void variants
│   ├── distraction-capture-sheet.tsx # 3-kind capture drawer
│   ├── ai-sidekick-panel.tsx       # 5-capability mock AI helper
│   ├── completion-reflection-card.tsx # 5-field reflection form
│   ├── recent-sessions-list.tsx    # history timeline
│   ├── best-time-chart.tsx         # 4-band bar chart (SVG-free)
│   ├── consistency-card.tsx        # density / peak sparklines
│   ├── focus-preferences-form.tsx  # defaults form
│   └── index.ts                    # components barrel
├── app/(app)/focus/
│   ├── layout.tsx
│   ├── page.tsx                    # home
│   ├── start/                      # intake
│   ├── session/                    # live
│   ├── history/                    # stats
│   └── settings/                   # preferences
└── tests/lib/focus/                # vitest suite
```

---

## 3. Closed sets

All categorical values are typed via `as const` arrays exported from `web/lib/focus/types.ts`.

### 3.1 Focus mode (`FocusMode`)

5 values. `meditation` lives in the Journal pillar; `coding` and `writing` collapse into `deep_work` because they share the system posture (protect attention, block reactive work).

```ts
export const FOCUS_MODES = ["deep_work", "creative", "learning", "planning", "custom"] as const;
```

### 3.2 Session state (`FocusSessionState`)

5 values. See `FOCUS_SESSION_STATES` above.

### 3.3 Distraction kind (`DistractionKind`)

3 values. Captures never auto-promote; the user decides at reflection time.

```ts
export const DISTRACTION_KINDS = ["idea", "task", "question"] as const;
```

### 3.4 Ambient variant (`AmbientVariant`)

3 visual canvases:

- `library` — warm wood tones, focused study energy
- `forest` — cool organic greens, slow breath
- `void` — absolute minimalism, pure deep work

### 3.5 Ambient audio (`AmbientAudio`)

UI stub only — no sound files in fixtures.

```ts
export const AMBIENT_AUDIO = ["none", "rain", "coffee_shop", "ocean"] as const;
```

### 3.6 Sidekick capabilities (`SidekickCapability`)

5 strictly-scoped tools; **never** more.

```ts
export const SIDEKICK_CAPABILITIES = [
  "explain_concept",
  "break_down_subtask",
  "summarize_notes",
  "answer_question",
  "park_question",
] as const;
```

### 3.7 Energy after (`EnergyAfter`) + quality (`SessionQuality`)

```ts
export const ENERGY_AFTER_VALUES = ["drained", "steady", "energized"] as const;
export const SESSION_QUALITIES = ["flow", "productive", "scattered", "stuck"] as const;
```

### 3.8 Insight categories (`FocusInsightCategory`)

6 values. One insight per category per deriver call — capped at 6.

```ts
export const FOCUS_INSIGHT_CATEGORIES = [
  "best_time",
  "longest_session",
  "streak_improvement",
  "mode_effectiveness",
  "recovery_pattern",
  "interruption_source",
] as const;
```

### 3.9 Streak pattern (`StreakPattern`)

Non-addictive trilogy:

```ts
export const STREAK_PATTERNS = ["density", "peak", "rhythm"] as const;
```

Used in the home card. **NEVER** a 🔥 day count. See §6 for rationale.

### 3.10 Empty variants (`FocusEmptyVariant`)

```ts
export const FOCUS_EMPTY_VARIANTS = ["blank", "first_plan", "no_history", "all_caught_up"] as const;
```

### 3.11 Duration presets

```ts
export const DURATION_PRESETS_MINUTES = [15, 25, 45, 90, 120] as const;
export const DEFAULT_DURATION_MINUTES = 90; // mirrors calendar TARGET_MINUTES
export const MAX_DURATION_MINUTES = 240;
```

---

## 4. Math anchors

These constants are **load-bearing** and propagated to tests:

| Anchor                          | Value                                              | Lives in                                                       |
| ------------------------------- | -------------------------------------------------- | -------------------------------------------------------------- |
| `FOCUS_FIXTURE_NOW`             | `"2026-08-12T14:30:00.000Z"` (Wed afternoon)       | `web/lib/focus/types.ts`                                       |
| `DEFAULT_DURATION_MINUTES`      | `90`                                               | `web/lib/focus/types.ts` (mirrors calendar `TARGET_MINUTES`)   |
| `MAX_DURATION_MINUTES`          | `240`                                              | `web/lib/focus/types.ts`                                       |
| `WORK_START_HOUR / END_HOUR`    | `08:00–18:00`                                       | `web/lib/focus/derive-recommendation.ts`                       |
| `DEFAULT_GAP_MINUTES`           | `= DEFAULT_DURATION_MINUTES` (90)                  | `web/lib/focus/derive-recommendation.ts`                       |
| `WINDOW_DAYS` (streak)          | `14`                                               | `web/lib/focus/derive-focus-streak.ts`                         |
| `RECENT_7D_DAYS`                | `7`                                                | `web/lib/focus/derive-focus-streak.ts`                         |
| `MORNING_START_HOUR / END_HOUR` | `06:00 / 11:00`                                     | `web/lib/focus/derive-focus-streak.ts` + `…insights.ts`        |
| `HISTORY_WINDOW`                | `6` (sessions inspected for context)               | `derive-session-preview.ts`, `derive-session-quality.ts`        |
| `SHORT_DURATION_MIN`            | `25` (recovery-pattern detection)                  | `derive-focus-insights.ts`                                      |
| `LONG_DURATION_MIN`             | `90` (recovery-pattern detection)                  | `derive-focus-insights.ts`                                      |
| `QUIET_WINDOW_HOURS`            | `72` (all_caught_up empty-state)                   | `derive-empty-state.ts`                                         |
| `RECENT_WINDOW_DAYS`            | `14` (first_plan empty-state)                      | `derive-empty-state.ts`                                         |

---

## 5. Anchor calendar

`FOCUS_FIXTURE_NOW = "2026-08-12T14:30:00.000Z"` is **Wednesday afternoon**.

- **Why Wednesday afternoon?** Mid-week, after the analytics briefing of Monday morning, with two completed focus sessions already in scope, and the next 4pm meeting in mind. The ideal demo point: shows history + recommendation + plan intake.
- **Why 14:30 specifically?** Allows fixtures to model a *completed morning block* (calendar 09:30 deep-work block for biology) and an *active afternoon session* in progress. The escape of an in-progress session with zero completed yet is what makes `/focus/history` feel lived-in.

---

## 6. Anti-patterns (deliberately avoided)

These are decisions the codebase will reject even when the user wants them, because they are well-known traps:

1. **🔥 day-count streak.** Punishing when streak breaks. Replace with **density / peak / rhythm**.
2. **Spring-bounce timer transitions.** Unsettling during deep work. Use slow cubic-bezier fades only.
3. **Auto-promoting captured distractions** to global tasks mid-session. The user decides at reflection time so context is preserved.
4. **AI sidekick that "checks in".** Sidekick is fully opt-in and never opens a thread on its own.
5. **A "live" embedded audio player.** Audio assets are externalized. UI selector shows options; runtime is silent.
6. **Complex multi-axis filters** on history. Orovi ships an opinionated Recent / Best time / Consistency triad.

---

## 7. Accessibility

- WCAG AA contrast on focus color (`--focus` teal).
- Keyboard-first: every interactive control is a `<button>` or `<input>`.
- Reduced-motion fallback disables all transitions.
- Ambient canvas is `aria-hidden`; the description is in an `sr-only` span for screen readers.
- Distraction capture sheet is a real `<dialog>` semantics with `role="dialog"` and labelled close button.
- AI sidekick panel never auto-focuses the textarea; the user must intentionally click.
- Tap targets ≥ 44px on mobile.

---

## 8. Routing

Nested routes that mirror the calendar + journal pillar layouts:

- `/focus` — home (server)
- `/focus/start` — intake (client wrapper)
- `/focus/session` — live (client wrapper)
- `/focus/history` — history/stats (server)
- `/focus/settings` — preferences (client wrapper)

The live session interactive wrapper owns its own state machine and is the heaviest single surface in the pillar.

---

## 9. Future integration points

The Focus pillar is a **session-history producer** for the following:

- **Analytics** — `personal_score.update(focus)` reads `SessionReflection.energy_after` and `quality`.
- **Memory** — when `reflection.linked_journal_entry_id` is set, the memory pillar offers to upgrade to a MemoryRecord.
- **Tasks** — `next_step_task_id` lights up the next task in the Today's Focus card.
- **Journal** — `linked_journal_entry_id="auto-suggested"` triggers the journal entry composer with the reflection body pre-filled.

These integrations are reserved in the data contract but the live connectors are out of scope for this pillar.

---

## 10. Single source of truth

If a number, label, or category lives in this doc, the code must mirror it. If you change the math, you change the doc. If you change the doc, the tests catch the drift.

The barrel `web/lib/focus/index.ts` and `web/components/focus/index.ts` are the public API. Anything not re-exported from those barrels is **private** and may move freely.
