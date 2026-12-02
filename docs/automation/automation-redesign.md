# Automation — Design Source of Truth

This document is the contract every Automation-pillar file (lib / components / routes / tests) follows. If you add a closed-set list, an enum, or a behavior that diverges from this doc, update the doc first.

## 1. Product framing

Orovi should not just respond. Orovi should help things happen automatically.

Automations are **calm**, **explicit**, and **user-owned**:

- They never activate silently.
- They never hide what they touch.
- They never run a destructive action without per-run approval.
- They are not streaks. They are not pressure. They are infrastructure.

The closed-set grammatical model (`Trigger → Condition → Action`) keeps the system honest. Node-graph builders look powerful on the surface but hide intent, cadence, and destructive classification. We use a 3-block form, not a canvas.

## 2. Closed-set grammar

12 TriggerKinds / 5 ConditionKinds / 10 ActionKinds — bounded by `TRIGGER_KINDS` / `CONDITION_KINDS` / `ACTION_KINDS` constants in `web/lib/automation/types.ts`. Each kind has a strongly-typed payload. Free-form domain objects are not allowed.

### Trigger kinds

| Kind | Cadence | Notes |
| --- | --- | --- |
| `schedule.morning` | daily 07:00 | RO |
| `schedule.evening` | daily 20:00 | RO |
| `schedule.weekly` | weekday + hour | RO |
| `schedule.monthly` | day-of-month + hour | RO; clamped to day 1–28 |
| `calendar.event_start` | event-driven | RO |
| `calendar.event_end` | event-driven | RO |
| `task.completed` | event-driven | RO |
| `task.created` | event-driven | RO |
| `goal.milestone_reached` | event-driven | RO |
| `journal.entry_created` | event-driven | RO |
| `knowledge.note_created` | event-driven | RO |
| `ai.pattern_detected` | event-driven | RO; AI-detected habits |

### Condition kinds

| Kind | Notes |
| --- | --- |
| `has_open_tasks` | boolean filter |
| `no_open_tasks` | boolean filter |
| `within_quiet_hours` | against `preferences.quiet_hours` |
| `energy_band` | morning / afternoon / evening (anchored at `ENERGY_BAND_*` constants) |
| `goal_has_active` | boolean filter on a goal id |

### Action kinds

`<ACTION_KINDS>` lists 10. `DESTRUCTIVE_ACTION_KINDS` declares 5 of them as ring 2. The deriver + UI + lint all honor this set.

## 3. Permission model — 3 rings

```
ring 0  read       read-only access to pillar collections
ring 1  write      create / update records the user opted into
ring 2  destructive destructive writes that require per-run approval
```

- A `ScopeDefinition` carries `reads`, `writes`, `destructive_actions`, `cadence`, `destructive_needs_elevation`, `disabled_by_user`.
- Destructive actions expand the ring to 2; UI flags them visually, lint warns or blocks them, dispatcher requires elevation per run.
- New automations default to `destructive_needs_elevation = true`.

## 4. Lint rules

`deriveRunLint(automation, quietHours)` returns a `LintReport` of issues + verdict.

| Issue kind | Verdict | Trigger |
| --- | --- | --- |
| `unconditional_run` | info | schedule.* trigger with empty conditions |
| `runs_in_quiet_hours` | warn | schedule.* with hour inside `quiet_hours` band |
| `ambiguous_cadence` | warn | schedule.weekly without explicit weekday |
| `destructive_without_elevation` | warn | ring-2 actions present AND elevation off |
| `missing_scope` | block | actions declare writes, scope.writes empty/incomplete |
| `invalid_trigger_action_combo` | block | `ai.pattern_detected` + ring-2 actions + no elevation |

`verdict = max(severity)` with severity ordering `clean < info_only < needs_warning < blocked`.

## 5. Closed-set empty-state variants

4 branches, picked by `deriveAutomationEmptyState(inputs)`:

1. `blank` — no automations, no suggestions, raw preferences
2. `first_setup` — preferences set, no automations yet
3. `paused` — at least one automation, ALL paused
4. `suggested` — open AI suggestions exist, no automations

CTA copy lives in `web/lib/automation/empty-copy.ts`. Each variant gets a one-line headline + a single CTA. No multi-line paragraphs.

## 6. Language & numerics

Length budgets are mandatory. Empty-state headlines are < 60 chars. Copy avoids "rule", "routine", "execute", "destroy". Arming-prevented copy is short: "Fix before arming".

Numbers in math anchors:

- `SUGGESTION_VISIBLE_MIN_PCT = 50`
- `SUGGESTION_VISIBLE_MAX = 3`
- `RUNS_PER_WEEK_HEALTHY_MIN = 1`
- `RECURRING_TASK_PATTERN_MIN_WEEKLY = 2`
- `CALENDAR_BLANK_PATTERN_MIN_OCCURRENCES = 3`
- `JOURNAL_CADENCE_MIN_PER_WEEK = 3`
- `GOAL_MILESTONE_GAP_DAYS = 14`
- `HISTORY_WINDOW_DAYS = 30`
- `UNDO_WINDOW_HOURS = 24`

## 7. Language: non-addictive framing

`Automation`, `Run`, `Undo` — terminology borrowed from Focus. NOT `Rule`, `Execution`, `Rollback`. The vocabulary reinforces ownership without pressure.

## 8. Deterministic ID generator

Every fixture / test gets a deterministic `automation-N`, `run-N`, `suggestion-N` prefix. `resetAutomationIdCounter()` is exposed so test runs are monotone and reproducible across the suite.

## 9. Inbound surface — `AutomationInputs`

The derivers never import sibling lib folders. The bundle carries typed `Lite` projections from each pillar:

```ts
interface AutomationInputs {
  automations: Automation[];
  runs: AutomationRun[];
  suggestions: AutomationSuggestion[];
  habits: {
    tasks: TaskLite[];
    goals: GoalLite[];
    calendar: CalendarEventLite[];
    journal: JournalEntryLite[];
    knowledge: KnowledgeNoteLite[];
  };
  preferences: AutomationPreferences;
  quiet_hours: { start: string; end: string } | null;
}
```

## 10. Routes

- `/automation` — home (`<AutomationHome>` / `<AutomationEmptyState>`)
- `/automation/builder` — `<AutomationBuilder>` client
- `/automation/history` — `<AutomationHistoryView>` server
- `/automation/settings` — `<AutomationSettings>` server

All four inherit from `web/app/(app)/automation/layout.tsx`.

## 11. Visual direction

- Compact, calm, dark-first.
- One elevated hero card above the fold.
- Trigger / Conditions / Actions rendered horizontally on `FlowDiagram` (CSS grid, no SVG, no Rect flow libraries).
- Destructive actions get a `warning` ring chip — visible at every elevation in the UI.
- Permission card is implied at all times; we never build a flow that hides scope.

## 12. Anti-patterns (avoid these)

- Drawing the automation on a React Flow / node-graph canvas.
- Letting users author custom trigger / action JS.
- Letting destructive actions run silently.
- Showing multiple per-run override dialogs per automation.
- Using "🔥" or "streak" visual language anywhere on automation.
- Importing `web/lib/tasks`, `web/lib/journal`, etc. directly from automation.
- Auto-disabling a paused automation when conditions change.
- Hardcoding `Math.random()` for IDs in derivers / fixtures.

## 13. Component & test parity

15 components in `web/components/automation/`. 8 test files in `web/tests/lib/automation/` + `web/tests/components/automation/`. Test factories live in `web/tests/lib/automation/_factories.ts` and provide `makeAutomation`, `makeRun`, `makeSuggestion`, `makeInputs`.

## 14. Closed-set exhaustiveness

Every picker renderer carries an `<span className="sr-only">{ALL_KINDS.join(',')}</span>` marker. TypeScript exhaustiveness checks (`const _e: never = k`) live in switch statements. If a closed set adds a member, both markers must be visible to maintain compile-time and runtime safety.

## 15. Future-friendly options

- Multi-user collaboration: the `id`, `owner_id` fields are already in the shape.
- Network source: every ID is deterministic, every ISO timestamp is a string, the deriver never reaches for backend.
- Reflections / run notes: the `AutomationActionReceipt.message` field already accepts a quiet message.
- Plugin marketplace: `extensions` in `web/config/navigation.ts` is the hook.

When extending, never bypass the closed-set: add a member, update `types.ts`, update the picker, the lint, the empty-state, the test factory, and this doc.
