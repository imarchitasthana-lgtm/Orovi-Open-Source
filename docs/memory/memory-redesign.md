# Memory Center — design source of truth

**Audience:** UI engineers, designers, future contributors.
**Pillar:** `web/lib/memory/`, `web/components/memory/`, `web/app/(app)/memory/`.
**Mirror of:** the tasks + goals + journal + knowledge + calendar design docs.

The Memory Center is **the cross-pillar aggregate home that surfaces every fact the AI has learned about the user** — preferences, goals, routines, learning threads, projects, important events — and the controls that keep that memory owned by the user. It is the privacy checkpoint Orovi's design bible calls for, lifted out of `/settings/trust` and given its own top-level destination.

---

## Design philosophy

The Memory Center answers four questions, every visit:

1. What does Orovi know about me?
2. Why did Orovi recommend this?
3. What patterns has it discovered?
4. How has my memory changed?

The dashboard answers the first question from a glance. The "Why am I seeing this?" panel answers the second. The insight strip answers the third. The timeline answers the fourth. Every interaction is reversible — archive a memory, reject a suggestion, change a privacy mode — and nothing is ever saved silently.

---

## Domain model

`web/lib/memory/types.ts` is canonical. The upstream `AIMemory`, `MemorySource`, `PrivacyPreferences`, and `PrivacyMode` shapes live in `web/lib/api/privacy.ts`; the memory module re-exports them so the dashboard wires up the moment the hub endpoints land.

| Type | Role |
| --- | --- |
| `Memory` | Re-export of upstream `AIMemory`. Title, description, source, importance, tags, archived. |
| `MemoryCategory` | One of `goal \| project \| book \| preference \| routine \| context` with friendly UI labels. |
| `MemorySource` | One of `conversation \| journal \| reading \| task \| goal \| manual \| imported` (upstream). |
| `MemoryImportanceTier` | `low` (< 0.5), `medium` (0.5–0.79), `high` (≥ 0.8). |
| `Personality` | `communication_style` × `planning_style` + last-updated timestamp. |
| `MemorySuggestion` | One pending proposal to remember something the AI detected — never silently approved. |
| `MemoryInsight` | One pattern observation derived from the active memory bank. |
| `RecommendationExplanation` | Bullet-list "Why am I seeing this?" payload with confidence. |
| `MemoryTimelineMoment` | One chronological highlight with significance tier. |
| `MemorySearchHit` | One search result with score, matched fields, snippet. |
| `MemoryEmptyState` | Discriminated union of 4 forward-moving empty variants. |
| `MemoryHomeView` | Discriminated union for the dashboard branch. |

`everything = () ⇒ discriminated union` is the rule: components never receive a half-formed memory list.

---

## Derivation surface (the Memory Center's "brain")

Six pure modules consume `Memory[]` + `MemorySuggestion[]` and return deterministic, lightweight value-objects.

| Module | Output |
| --- | --- |
| `derive-memory-insights.ts` | Ordered pattern observations. Pattern-strength, memory-growth, recurring-preference, stale-memory, source-diversity. |
| `derive-suggestions.ts` | Pending queue, ordered by suggested_importance desc then created_at desc, capped at 6. |
| `derive-recommendation-explanation.ts` | Confidence tier (low / medium / high) derived from supporting-memory count. |
| `derive-empty-state.ts` | Four-variant forward-moving composer: blank, just_meeting, ready_to_suggest, rich_bank. |
| `derive-memory-search.ts` | Field-weighted scoring: title 0.45, description 0.30, tags 0.15, reason 0.10. |
| `derive-memory-timeline.ts` | Chronological moments inside the 30-day horizon (configurable). |

### Calibration anchors (the user-facing rules)

| Rule | Anchor | Effect |
| --- | --- | --- |
| Pattern strength | Top-importance memory ≥ 0.8 with ≥ 2 peers | `info \| pattern_strength` insight. |
| Memory growth | Active count ≥ 6 | `info \| memory_growth` insight. |
| Recurring preference | ≥ 2 preference memories | `info \| recurring_preference` insight + link to personality. |
| Stale memory | ≥ 1 active memory with `last_used_at > 60 days ago` | `advisory \| stale_memory` insight + link to controls. |
| Source diversity | ≥ 4 distinct sources | `info \| source_diversity` insight. |
| Suggestion rank | `suggested_importance` desc, `created_at` desc | Top-N up to MAX_SUGGESTIONS = 6. |
| Explanation confidence | 0 supporting memories = low; 1–2 = medium; 3+ = high | Visible badge on the explainer. |
| Search field weights | title 0.45 / description 0.30 / tags 0.15 / reason 0.10 | Score = min(1, sum), tied by `last_used_at` desc. |
| Empty-state branching | 0+0 → blank; 0 memories + ≥1 pending → just_meeting; 1–3 memories + 0 pending → ready_to_suggest; ≥ 4 memories or ≥ 1 pending → rich_bank. | Forward-moving copy in every variant. |

Every stress case above is covered by `tests/lib/memory/`.

---

## UI surface

| File | Role |
| --- | --- |
| `components/memory/memory-card.tsx` | One memory record with importance badge, source chip, tag chips, last-used chip, archive affordance. |
| `components/memory/memory-suggestion-card.tsx` | One pending proposal with anchor memories, importance badge, Approve / Reject affordances. |
| `components/memory/recommendation-explainer.tsx` | "Why am I seeing this?" panel with deep-link to source memory id. |
| `components/memory/personality-card.tsx` | Read view of communication + planning style with edit affordance. |
| `components/memory/memory-controls-card.tsx` | Privacy-mode preset radio cards. |
| `components/memory/memory-timeline-section.tsx` | Vertical chronological list with significance dots coloured by importance tier. |
| `components/memory/memory-search-bar.tsx` | Client interactive search; renders `deriveMemorySearch` results inline. |
| `components/memory/memory-dashboard.tsx` | Top-level composite; composes insight strip + personality + controls + pending + bank + search + timeline. |
| `components/memory/personality-indicator.tsx` | Status chip — keeps the dashboard's 3-up grid in rhythm. |
| `components/memory/index.ts` | Components barrel. |

### Routes

- `/memory` — **NEW** Memory Center dashboard (insight strip + personality + privacy + pending + bank + search + timeline).
- `/memory/search` — **NEW** Dedicated search surface; renders example "Why am I seeing this?" beside the search input.
- `/memory/personality` — **NEW** Personality settings; renders the read view + a full overview of every communication_style + planning_style option.
- `/memory/controls` — **NEW** Privacy controls; radio preset cards for the five `PrivacyMode` values + memory actions row.
- `/journal/memory` — Existing journal-bounded memory bank (back-compat preserved).
- `/settings/trust` — Existing Trust & Privacy Center; remains as the high-level legal/privacy hub (back-compat preserved).

---

## Accessibility

- The memory dashboard renders every interactive element with `aria-label` (edit / archive / search / privacy-mode preset).
- The search bar exposes matched-field chips so the score breakdown is transparent.
- The recommendation explainer uses `<aside aria-label=…>` to context the panel.
- Timeline significance dots are never colour-alone — each dot is paired with category + source text.
- Privacy-mode radios use `<fieldset>` + `<legend>` with the legend visually hidden via `sr-only`.
- Every "colour-only" badge in the surface — importance, confidence, and significance — is paired with a text label.

---

## Deferred

| Work | Status | Notes |
| --- | --- | --- |
| Live `use-memory` hook | Deferred | Hook isn't shipped; the dashboard reads fixtures today. Wire up via the upstream `listMemories` / `searchMemories` / `getPrivacyPreferences` from `lib/api/privacy.ts` once the live data layer lands. |
| Approve / Reject mutation endpoints | Deferred | The hub needs `POST /memory/suggestions/{id}/approve` + `reject`. UI ships the affordance; mutation is wire-up. |
| Edit personality mutations | Deferred | Until the hub exposes `PATCH /users/me/personality`. |
| Memory search history | Deferred | Surface is key-local today; consider a `/memory/search/history` sub-route after launch. |
| Cross-pillar auto-linking from new sources (calendar events, knowledge entries) | Deferred | The type already accepts `MemorySource = "calendar" \| "knowledge"` upstream; the dashboard displays them when present. |
| Memory units — seconds since first import | Deferred | Add a `MemoryAgeBucket` once the bank reaches thousands of rows. |

---

## Follow-on

| Work | Notes |
| --- | --- |
| Live `use-memory` hook | Replace fixture data with `listMemories` + `getPrivacyPreferences` calls. |
| Recommendation explainer wiring | Surface the bullet-list panel whenever an AI recommendation is rendered elsewhere (Today page, Calendar intelligence, Task focus). |
| Personality editor interactivity | Add approve/save semantics using `updatePrivacyPreferences` and a new `PATCH /users/me/personality` endpoint. |
| Memory cards = surface of memory in other dashboards | Embed the card on `/journal/[id]` (the source-entry's memory linkage) and the calendar's `GoalAlignmentPanel`. |
| Why-am-I-seeing-this popovers everywhere | The bullet-list pattern generalizes beyond memory. Once calibrated here it becomes the trust pattern Orovi ships in product prompts. |
| Privacy mode SwitchBoard | Add a quiet-mode quick-toggle to the sidebar that switches between Standard and Private Session instantly — the preset cards here become the assistive picker for that surface. |
