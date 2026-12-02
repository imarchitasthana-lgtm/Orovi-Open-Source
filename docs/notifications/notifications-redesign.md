# Orovi — Notifications redesign

> A proactive intelligence layer, not a notification center.
> **Status:** foundation shipped; hub endpoints pending (B-53 + B-11).

The seventh cross-cutting pillar after **calendar · journal · knowledge · goals · memory · search**. The notifications layer sits on top of every other pillar, scoring urgency and importance against cross-pillar state to deliver one quiet, deliberate nudge at a time.

## Goals

- **Answers "what actually deserves my attention?"** — never "what's new?".
- **Importance over frequency.** Five-tier ladder. Quiet intelligence by default.
- **One quiet card, not a red-dot haystack.** A single primary action per notification.
- **Every action has an explanation.** "Why am I seeing this?" is never optional.
- **Opt-in for everything loud.** Quiet hours + opt-in briefing + opt-in evening review.

## Closed-set taxonomy

| Dimension | Size | Purpose |
|---|---|---|
| `NotificationKind` | 10 | semantic source (`deadline · schedule · goal_momentum · habit · ai_insight · system · achievement · conversation · quiet · evening_review`) |
| `InboxBucket` | 6 | semantic tray (`important · recommended · insights · reminders · achievements · updates`) |
| `NotificationTier` | 5 | visual priority (`critical · high · default · low · silent`) |

`SourceEntity.kind` reuses `SearchableKind` from `@/lib/search` to keep cross-pillar deep-links in one closed set rather than inventing a parallel taxonomy.

## Priority formula

```
score = urgency * 0.5
      + importance * 0.3
      + confidence * 0.2
```

Then mapped to a 5-tier ladder via the `NOTIFICATION_PRIORITY_THRESHOLDS` constant ladder (`critical ≥ 0.75`, `high ≥ 0.55`, `default ≥ 0.30`, `low ≥ 0.10`, anything below 0.05 → `silent`).

- **Urgency dominates** because deadlines and time-windows are first-class signals.
- **Importance** is identity-driven (which goal, which relationship).
- **Confidence** gates whether an AI opinion surfaces at all — see `derive-explanation.ts`.

`break_through_quiet_hours` flips on when `urgency ≥ 0.9` so a single hard deadline never falls under silence.

## Pure derivers

| File | Output |
|---|---|
| `derive-priority.ts` | `{ score, tier, break_through_quiet_hours }` + `annotatePriority()` |
| `derive-batched-inbox.ts` | `InboxBatches` (6 trays) |
| `derive-daily-briefing.ts` | `DailyBriefing` (or `null` when opted out) |
| `derive-evening-review.ts` | `EveningReview` (or `null` when opted out) |
| `derive-quiet-work.ts` | `QuietWork` (sorted, capped, sorted) |
| `derive-explanation.ts` | `InsightScreenDecision` (insights / proposed / hidden) |
| `derive-empty-state.ts` | `NotificationEmptyState` (5 variants) |

Every deriver is `pure` and `deterministic`. Inputs are plain TypeScript shapes; outputs are always one of the closed-set discriminated unions. No React, no hub calls.

## Inbox surface

Three rendering surfaces, all server-renderable:

1. **Topbar bell (`<NotificationBell>`)** — unread badge + count, top-1 tier dot, last-seen chip.
2. **Inbox popover (existing `<NotificationCenter>`)** — short triage list, kept for the "I just need to see the bell" flow.
3. **`/inbox` route (`<InboxShell>`)** — full layout: briefing + review + 6 trays + quiet-work footer.

When the hub inbox endpoint ships (B-53), the topbar bell + popover consume the same `InboxView` discriminated union the route shell does.

## Daily briefing

`DailyBriefing` is the morning hero. Four tiles + a focus recommendation callout:

- **Calendar** — next event + free-block count + conflict flag.
- **Priorities** — overdue / today / deep-work block minutes.
- **Goal** — current goal title + days_to_target + recommended focus.
- **Journal** — last-entry recency + suggested-now flag.
- **Focus recommendation** — single line, deterministic copy.

Confidence buckets per tile render as chips (high / medium / low). Never colour-alone: every chip pairs text + dot.

When `prefs.daily_briefing_enabled = false`, the briefing returns `null` from `deriveDailyBriefing` and the inbox renders a forward-moving "no briefing" empty state.

## Evening review

`EveningReview` is opt-in (`prefs.evening_review_enabled`). When opted in, it surfaces at the bottom of the inbox:

- Completed highlights.
- Goal progress nudge.
- Learning thread (from memory).
- Tomorrow priorities (capped at 5).
- Optional opt-out acknowledgement.

Confidence tiers up with input density. The acknowledgement copy is gentle — a quiet day earns kudos, never a "you failed to do X".

## Quiet intelligence

`NotificationKind = "quiet"` never badges the bell. Six `QuietWorkKind`s cover silent activity:
`silent_review_prepared · conflict_detected · priority_updated · weekly_review_drafted · connection_discovered · memory_consolidated`.

The "Today's quiet work" footer on the inbox lists the last 12 entries. Sort: newest first. Disclosure tone: "Quiet work is logged transparently. Orovi never hides activity from you."

## AI proactive insights

`ai_insight` notifications get a `ProactiveInsightCard` with a mandatory disclosure block:
- rationale + inputs_used list (mirror the memory explainer).
- confidence badge (`high · medium · low`).
- one quick action (always exactly one).

The `screenInsightForSurface` gate respects a confidence floor (`0.7`) and the user's `ai_permission`:
- `off` → hidden entirely (still user-promotable on demand).
- `review_only` → below floor goes to a `proposed` tray.
- `auto` → above floor surfaces directly.

## User controls

`NotificationSettingsCard` covers the same surface the existing `/settings/notifications` lacks (B-53 endpoint pending):

- 10 kind enable/disable chips.
- Quiet hours row + urgency break-through toggle.
- Daily briefing + evening review opt-in chips.
- Communication style radio (concise · encouraging · analytical).
- AI permission radio (off · review_only · auto).

The inbox's own `/inbox/settings` route is intentionally distinct from the global settings page; it surfaces the most-frequent toggles without scrolling through the full settings tree.

## State machines

`NotificationBellState` is a 6-branch discriminated union:
`idle · hydrating · unread · dismissed · snoozed · all_read`.

`InboxView` is a single object with `prefs` and `empty: NotificationEmptyState | null`. Empty variants: `fresh_inbox · all_caught_up · ai_silent · no_briefing · quiet_mode`.

Every card respects the same `everything = () ⇒ discriminated union` discipline as the prior six pillars.

## Accessibility

- Bell uses `aria-label` with the unread count + top tier text.
- Badges pair text + colour (no colour-alone).
- The "Why this appeared?" disclosure uses `aria-expanded` on its toggle.
- Tier descriptions are surfaced via a visually-hidden `<p>` so screen-reader users hear the difference between `critical` and `default`.
- Reduced-motion users get no slide-up entrance animations (per the design bible).

## Routing model

```
/inbox                       — top hero (briefing + review + trays + quiet-work)
/inbox/briefing              — briefing-focused, no trays
/inbox/settings              — inbox-scoped settings (distinct from /settings/notifications)
```

The existing `/settings/notifications` page (harness from Phase 8.1) is preserved as the *full* settings surface — the inbox sidebar is the lightweight alternative.

## Cross-cutting consistency

- Counter types re-export `SearchableKind` from `@/lib/search` rather than inventing a parallel `ReferenceKind` enum.
- `ExplanationConfidence` matches the memory explainer's vocabulary.
- Insight card opens with the same `<ChevronDown> ← → <ChevronUp>` disclosure toggle shape as `<ProactiveInsightCard>` (mirror component for memory).
- The bell badge dot color matches the same axe a-priority color ramp used by `tasks`'s todo badge.

## Known limitations & hub gaps

The notification layer is renderer-complete but currently **wired only to deterministic fixtures**. The following hub endpoints are still required (per `docs/frontend/05-backend-feedback.md`):

- **B-53** — `GET/PUT /api/v1/users/me/notifications` for preferences sync.
- **B-11** — `GET /api/v1/dashboard/briefing` for consolidated cross-pillar data.
- **Notification stream** — SSE channel `notifications` for live arrival (currently local-only via `NotificationProvider`).

Until those endpoints ship:
- Preferences live in local-state inside `NotificationSettingsShell` (the `useState` wrapper).
- The inbox is rendered from `SAMPLE_NOTIFICATIONS` each request (idempotent — same input → same output).
- The bell badge count is computed from the static sample.

## Future work

- **Engagement signal** — once the hub has engagement metrics, fold `engagement_score` into the priority formula (down-weight notifications users routinely dismiss).
- **Snooze beyond "until later"** — surfaces snooze chips for "until tonight's review", "until tomorrow morning", "until Monday".
- **Cross-pillar action chips** — "Snooze + draft plan" bundles for habit + deadline kinds.
- **Voice delivery** — opt-in for daily briefing read-aloud via the existing `permissions-section.tsx` micro-permission.

## Files shipped this round

### Domain (`web/lib/notifications/`)
1. `types.ts` — closed-set taxonomy + state-machine discriminated unions + briefing/review/quiet/prefs shapes
2. `fixtures.ts` — `NOTIFICATION_FIXTURE_NOW` + 12 SAMPLE_NOTIFICATIONS + briefing + review + quiet work + default prefs
3. `derive-priority.ts` — `urgency*0.5 + importance*0.3 + confidence*0.2` + 5-tier ladder + annotator
4. `derive-batched-inbox.ts` — 6 tray bucketing + sort by priority desc, recency desc
5. `derive-daily-briefing.ts` — deterministic briefing composer
6. `derive-evening-review.ts` — opt-in evening reflection
7. `derive-quiet-work.ts` — silent intelligence log + sort + cap
8. `derive-explanation.ts` — confidence gate + style rehydrator + label helpers
9. `derive-empty-state.ts` — 5 inbox variants + total-count + in-quiet-hours branch
10. `index.ts` — single import barrel

### UI composites (`web/components/notifications/`)
11. `notification-card.tsx` — standard list item
12. `proactive-insight-card.tsx` — special-cased card + Why-this-appeared disclosure
13. `daily-briefing-card.tsx` — 4-tile hero with confidence dots + focus recommendation
14. `evening-review-card.tsx` — opt-in reflection renderer
15. `quiet-work-list.tsx` — silent work log (server-renderable)
16. `inbox-shell.tsx` — top-level compositor that always renders at least one branch
17. `notification-bell.tsx` — topbar bell trigger with discriminated-state renderer
18. `notification-settings-card.tsx` — preferences editor (server-renderable shell)
19. `index.ts` — components barrel

### Routes (`web/app/(app)/inbox/`)
20. `layout.tsx` — server-shell layout
21. `page.tsx` — full inbox from fixtures
22. `briefing/page.tsx` — briefing-focused
23. `settings/page.tsx` — settings server shell
24. `settings/settings-interactive.tsx` — client wrapper with local-state prefs

### Tests (`web/tests/lib/notifications/`)
25. `_factories.ts` — shared test factory
26. `derive-priority.test.ts` — 9 tests covering formula + ladder + annotator idempotence
27. `derive-batched-inbox.test.ts` — 10 tests covering filters + bucket assignments + sorting
28. `derive-daily-briefing.test.ts` — 6 tests covering headline / why / focus / determinism
29. `derive-evening-review.test.ts` — 6 tests covering opt-out + headline + confidence
30. `derive-quiet-work.test.ts` — 5 tests covering sort + cap + headline tiers
31. `derive-explanation.test.ts` — 7 tests covering gate + style prefix + label helpers
32. `derive-empty-state.test.ts` — 6 tests covering all 5 variants + total count guard

### Doc
33. `docs/notifications/notifications-redesign.md` — this file

## Design contract

- **Stopped the dock from earning badges.** Quiet kind + silent tier + bell badge = zero.
- **No colour-alone.** Every badge pairs text + colour.
- **Motion-safe.** Slide-up entrances for new arrivals, fade for stable, nothing positional for reduced-motion users.
- **Pre-deriver contract.** All inputs deterministic-pinnable to `NOTIFICATION_FIXTURE_NOW`. Every test uses the same calendar anchor.
- **Single import path.** `@/lib/notifications` for the lib, `@/components/notifications` for composites.

## Cross-pillar effect

The notification layer is *the* connective tissue across the other six pillars. Once the hub endpoints land, the intelligence layer can:

- Subscribe to live cal/task/goal/journal/memory/chat streams.
- Re-derive the inbox + briefing on demand.
- Push the same `InboxView` discriminated union into the bell, the popover, and the inbox route — same data, three surfaces.

Until then, the foundation is renderer-complete and exercised by 49 vitest assertions across 7 deriver tests.
