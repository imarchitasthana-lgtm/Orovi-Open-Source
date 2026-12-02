# Journal system — design source of truth

**Audience:** UI engineers, designers, future contributors.
**Pillar:** `web/lib/journal/`, `web/components/journal/`, `web/app/(app)/journal/`.
**Mirror of:** the tasks + goals + design-system docs in `docs/`.

The journal is **a private notebook for understanding yourself**, not a place where thoughts are stored. The intelligence layer shipped in this turn upgrades the writing surface so that every reflection contributes to a long-term picture.

---

## Design philosophy

A journal entry in Orovi should never "just disappear." The system owns four questions, every day:

1. What have I learned?
2. How have I changed?
3. What patterns keep appearing?
4. What should I focus on next?

The dashboard answers those four questions from a glance. The memory bank answers the unsettling but empowering one: **"What does Orovi remember about the user, and can they undo it?"**

---

## Domain model

`web/lib/journal/types.ts` is canonical for the intelligence layer. The upstream `JournalEntry` shape lives in `web/lib/api/journal.ts` and is re-exported through `@/lib/journal` for convenience.

| Type | Role |
| --- | --- |
| `JournalMemory` | A long-lived fact Orovi believes is worth remembering. |
| `MemoryCategory` | One of `decision | lesson | achievement | challenge | goal | idea | project | moment`. |
| `JournalInsight` | The coaching cue: severity, category, headline, body, optional CTA. |
| `ReflectionPrompt` | The single forward-moving question the dashboard surfaces. |
| `TimelineArc` | A chronological chapter split by a 4-day-gap rule. |
| `Mood` | `very_low | low | neutral | good | great`. |
| `JournalHomeView` | Discriminated union for the dashboard's loading/ready/empty/error branches. |

`everything = () ⇒ discriminated union` is the rule: components never receive a half-formed entry list.

---

## Derivation surface (the journal's "brain")

Three pure modules consume `JournalEntry[]` and return deterministic, lightweight value-objects.

| Module | Output |
| --- | --- |
| `derive-insights.ts` | Ordered coaching cues. Rhythm, memory-celebration, tag-pattern, mood-recap, scope-checkpoint. |
| `derive-prompts.ts` | The single best `ReflectionPrompt` for *now*. |
| `derive-timeline.ts` | `TimelineArc[]` plus the memoized variant for routes. |

### Calibration anchors (the user-facing rules)

The derivations bake in five rules from the design system doc, all deterministic:

| Rule | Anchor | Effect |
| --- | --- | --- |
| Thriving | 3+ distinct days in the last 7 days | `info|rhythm` insight + `active` prompt. |
| Drifting | 0 distinct days in last 7, most recent entry 7+ days ago | `advisory` insight + `silence` prompt. |
| Quiet | 7+ days since most recent entry *or* 1 entry this week | `advisory` insight + low-friction prompt. |
| Deep thinker | Any single entry at 350+ words or weekly average at 350+ | `deep` prompt — forward-look at next week. |
| Quick logger | 4+ entries averaging <80 words this week | `expand` prompt — pick one and grow it. |
| Corpus scope | 30+ entries saved | `scope` advisory — schedule a monthly review. |

Every stress case above is covered by the unit tests in `tests/lib/journal/`.

### Timeline grouping

`deriveTimeline()` splits the entry stream at any 4-day gap. A 4-day gap inclusive of the boundary stays in the same arc; 5+ days splits. The arc title heuristic picks the first-matching keyword from `ship | launch | decision | focus | quiet | reset | growth | reading | draft | iterate`; if nothing matches, the title is "Reflection arc."

The summary stitches the first ~80 chars from each of the first 3 entries into a 1-paragraph chapter prose.

---

## UI surface

| File | Role |
| --- | --- |
| `components/journal/reflection-prompt-card.tsx` | The single prompt card. Cadence chip + headline + body + action. |
| `components/journal/memory-review-card.tsx` | One memory, with source-entry link + delete affordance. |
| `components/journal/journal-timeline-list.tsx` | Timeline arcs list (chronological chapters). |
| `components/journal/index.ts` | Barrel re-export. |

### Routes

- `/journal` — **NEW** Journal Dashboard (replaces the old server redirect).
- `/journal/today` — Already shipping writing surface (unchanged).
- `/journal/[id]` — Already shipping entry view (unchanged).
- `/journal/recent`, `/journal/calendar`, `/journal/search` — Already shipping.
- `/journal/memory` — **NEW** Memory Bank — explicit "what Orovi remembers" surface with category filter chips and delete controls.
- `/journal/timeline` — **NEW** Timeline route — chronological arcs view.

The dashboard reads as:

```
Header + active-entry count
Coach banner (top insight)
Reflection prompt card
Recent entries strip
Insights row (top 3)
Memory bank preview with link to /journal/memory
Timeline arcs (top 4) with link to /journal/timeline
```

---

## Accessibility

| Surface | Contract |
| --- | --- |
| Reflection prompt card | Tab-able link to writing surface; cadence chip + icon aria-hidden. |
| Memory filter chips | `role="tablist"`, `role="tab"`, `aria-selected`; visible focus ring. |
| Memory delete control | `aria-label` includes the memory title; variance icon. |
| Dashboard coach banner | Headline is `<h2>` via CardTitle hierarchy. |
| Timeline list | `<ol>` + `aria-label`. |

Motion-safe patterns:
- Hover translations + scale on cards use motion-safe prefixes only.
- Mood trend strip (deferred to v2) will follow the same rule.

---

## Empty / loading / error contract

| State | Surface |
| --- | --- |
| Loading | Single `role="status"` line — never skeletons; the dashboard's empty page is also designed to be the empty-state pattern. |
| Error | `Card` + `role="alert"` + Retry link to `/journal`. Distinct from empty so a failed fetch never masquerades as "you have nothing". |
| Empty | `<ReflectionPromptCard>` + `<EmptyState>` always proposes one specific next step ("Open today's entry"). |

No state ever says "No entries yet." All empty copy is forward-moving.

---

## Privacy contract

The Memory Bank surface is the privacy checkpoint. Every memory card carries:

- A headline describing what Orovi believes.
- A "Why it matters" body (always).
- A direct link to the **source entry** Orovi read.
- A confidence badge (0–100%).
- A **Delete** button.

Memory extraction itself is solved client-side via the SAMPLE_MEMORIES fixtures today. When the server-side extraction endpoint lands, the shape is the same — `JournalMemory` is the contract and the UI doesn't change.

---

## Consistency audit snapshot

| Surface | Status |
| --- | --- |
| Domain types + Zod schema | Migrated to local `lib/journal/types.ts` for the intelligence layer; upstream `journalEntrySchema` unchanged. |
| Pure derivations | New — these *are* the standard. |
| Composites | Reuse Badge, Card, EmptyState, PageHeader, Container/Section/Stack from the design system. |
| Visual restraint | All animations motion-safe colour/opacity only; reduced-motion users never see positions shifting. |

No regressions to the existing writing surface, search, calendar, or recent pages.

---

## Cuts (deferred to follow-on work)

| Spec item | Status | Why |
| --- | --- | --- |
| Server-side memory extraction endpoint | Deferred | Backend hasn't shipped `/api/v1/journal/extract`. UI uses `SAMPLE_MEMORIES` today; swap to live data later without touching components. |
| Weekly / monthly rollup routines | Deferred | Requires history data + cron; the cadence enum exists so callsites can wire to it once the data lands. |
| Cross-pillar auto-linking (related tasks/goals/notes) | Deferred | Adds server pipeline; the memory shape already has `source_entry_id` so a future enrichment pass is purely additive. |
| Export pipeline (ZIP, PDF) | Deferred | Backend pipeline not in scope; UI affordance is a one-line `<Button>` when the route ships. |
| Privacy toggles + granular AI access controls | Deferred | Backend flags not in scope. The memory bank already supports delete; future broadcasts are pure fan-out. |

---

## Follow-on work

- **Mood-trend strip**: a 14-day mood sparkline that derives from `entry_metadata.mood`. The type system already supports it.
- **Reflection-prompt deep-links**: the writing surface accepts `?prompt=…` and pre-fills the first line; today the prompt card uses it but the surface doesn't honour it. Hook when the autofill snippet lands.
- **Pattern detection beyond tags**: per-word sentiment analysis of the last 30 days. Derivations build on top of `JournalEntry.content` only — server pipeline later.
- **Memory bank search**: filters by text + category. Category chips today; search when the design vocabulary grows.

---

**A journal in Orovi should feel like a private advisor who has read every page.**