# Analytics / Growth Intelligence — design source of truth

Orovi's 8th cross-cutting pillar. Aggregates the seven prior pillars (search, memory, knowledge, journal, calendar, goals, tasks, notifications) into a single "personal growth mirror" surface. **No backend dependency**; the derivers are pure, deterministic, and pinned to `ANALYTICS_FIXTURE_NOW = 2026-08-10T07:30:00Z`.

## Contract

| Term | Value |
| --- | --- |
| Personal scores | `Focus` · `Consistency` · `Momentum` · `Capture` (closed set) |
| Pillar sources | `Tasks` · `Journal` · `Goals` · `Calendar` · `Knowledge` · `Memory` · `Search` · `Notifications` · `Analytics` (self) |
| Severities | `urgent` · `advisory` · `info` (closed set, mirror of journal/goals) |
| Score bands | `quiet_lately` (0–49) · `steady` (50–69) · `strong_cadence` (70–89) · `peak_momentum` (90–100) |
| Velocity anchor | `SCORE_ANCHOR_STEADY = 67` (1 milestone/week ≈ steady) |
| Privacy pledge | "Orovi only compares you to your past self." (frozen constant) |

## Architecture

- **Types**: `web/lib/analytics/types.ts` — closed-set taxonomies + view-model shapes + frozen constants.
- **Fixtures**: `web/lib/analytics/fixtures.ts` — pinned sample data + helpers (`windowLabel`, `fromNow`, `composeWeekLabel`).
- **Derivers**: `web/lib/analytics/derive-*.ts` — pure composers; `__testables` aliased in the barrel.
- **Components**: `web/components/analytics/*` — premium composites re-using chart primitives (`GridProgress`, `Sparkline`, `HeroStat`, `MetricTile`, `Badge`, `Card`).
- **Routes**: `web/app/(app)/analytics/{layout,page,report/page,settings/page,settings/settings-interactive}.tsx` — server wrappers that compose the fixtures deterministically.

## Composition rules

1. The weekly-report composer takes `WeeklyReportInputs`, never imports other derivers. No circular imports across pillar barrels.
2. PillarSource ∈ {the 9 closed values}; new pillars must be added to this list, then to `derive-growth-insights.ts` rules.
3. The analytics insight shape extends the per-pillar shape: `{ id, pillar_source, dimension, severity, headline, body, reason, cta? }`. `reason` surfaces in the disclosure always (privacy-first).
4. Trend derivation uses monotonic deltas (`rising` if delta > +5, `stalling` if delta < -5, `steady` otherwise).
5. Score bands never appear *alone* — every band label pairs with a colour + a band-anchor text.

## Score math sketches

- **Focus**: `focus_pct × 100 + overload_bonus` where overload_bonus = `max(0, 4 − overload_days)`. 27% focus share + 1 overload day → ~31 pts → `quiet_lately`. 50% focus share + 0 overload days → 54 pts → `steady`.
- **Momentum**: `(completions_per_goal / 1) × 67`. 1 milestone per goal per week → 67 → `steady`. 0.5 per goal per week → 33 → `quiet_lately`. 2 per goal per week → 134 → `peak_momentum` (clamped at 100).
- **Consistency**: `(active_days / 7) × 100 + streak_bonus`. 5 of 7 → ~71 + 6 → 77 → `strong_cadence`.
- **Capture**: `(notes_this_week / 3) × 100 − orphan_penalty + collection_bonus`. 3 notes, 4 orphans, 0 new collections → 100 − 8 + 0 = 92 → `peak_momentum`.

## Insights

The growth-insight deriver:

1. Deduplicates candidate insights by `id` + `(pillar_source, headline)`.
2. Emits analytics-from-bundle rules (momentum-stalling urgent, peak info, focus-healthy info, rhythm info, orphan advisory, low-confidence disclosure).
3. Always emits at least one self-source info insight when candidates exist (“a quiet week on the analytics side”) so the strip never reads empty.
4. Cap default 6. Override `max` for specialised surfaces.

## Routes

| Route | Surface |
| --- | --- |
| `/analytics` | Overview — 4 score tiles + focus progress + momentum curve + insight strip + capture sidecar |
| `/analytics/report` | Weekly report — header + composer card with 7 sections (intro / wins / progress / challenges / patterns / change / priorities) |
| `/analytics/settings` | Controls — toggle grid over `AnalyticsPreferences` |

## Privacy

- The `Why this score?` disclosure is **open by default** (not hover-gated); the privacy contract is the central UX promise.
- No color-alone: every badge pairs text + colour + (optionally) icon.
- Every insight carries a `reason` field that surfaces verbatim in the disclosure.
- Settings expose a `Reset to defaults` button that returns the layer to the documented profile (visibility on, AI off).

## Empty-state copy

| Variant | Days active | Headline | Body |
| --- | --- | --- | --- |
| `no_data` | `< 3` | "Your mirror is calibrating" | "Save a few journal entries or tasks to start establishing your baseline. Patterns need a little signal." |
| `post_onboarding_calm` | `3..13` | "Patterns are still forming" | "Keep a natural rhythm — Orovi needs about a full week of activity to find your steady state." |
| `growth_loaded` | `≥ 14` | "Your baseline is set" | "Orovi has enough signal to surface subtle shifts in focus, momentum, and capture." |

## Validation

- 8 vitest files (mirrors notifications/test/inbox pattern)
- `tsc --noEmit` across lib + components + routes
- Cross-pillar vitest run: `tests/lib/{analytics,memory,knowledge,journal,calendar,goals,tasks,notifications,search}` must stay green
- Swiss-watch invariant: every § of the deriver is referenced from at least one component anchor

## Extension checklist

Add a new pillar source: enum, `_factories.ts`, fixtures, `derive-growth-insights.ts`. Add a new score: enum, `bandForScore`, `scoreX` composer, `derivePersonalScores`, `__testables`. Add a new chart primitive preference: surface context in `ScoreEvidence.observed_label` without claiming numbers that don't exist.
