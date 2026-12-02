# Universal command center — design source of truth

**Audience:** UI engineers, designers, future contributors.
**Pillar:** `web/lib/search/`, `web/components/search/` (intelligence layer on top of `web/components/ui/command-palette.tsx`).
**Mirror of:** the tasks + goals + journal + knowledge + calendar + memory design docs.

The universal command center is **the intelligence layer that turns Cmd+K into Orovi's operating system.** The foundation (`cmdk`-based `<CommandPalette>`, `useHotkeys`, `use-search`, `use-search-collections`, the upstream `SearchHit` Zod contract) is already shipping — Phase 1 + Phase 2 in `docs/frontend/`. This turn layers on top: discriminated `SearchableKind`, intent-aware search, AI answer mode, premium result cards, universal pillar coverage.

---

## Design philosophy

The command palette should *not* feel like a documentation search bar. Every keystroke should answer one of:

1. Can I find anything Orovi has?
2. Can I do something Orovi can do?
3. Can I ask a question Orovi can summarize?

The panel is modal, instantly available via `Cmd+K` / `Ctrl+K`, never breaks user context, and always pivots forward — no results lays out parallel "Create [query]" verbs so the user lands somewhere actionable.

---

## Domain model

`web/lib/search/types.ts` is canonical. The upstream `SearchHit` contract from `lib/api/search.ts` stays — `CommandResult` is a strict additive extension that keeps every existing palette consumer green.

| Type | Role |
| --- | --- |
| `SearchableKind` | Closed-set taxonomy: `task \| goal \| project \| event \| journal \| reading \| note \| chat \| memory \| setting \| action \| route`. |
| `SEARCH_HIT_CATEGORY_TO_KIND` | Maps upstream `SearchHit.category` strings to the closed-set enum. Unknown categories fall back to `"route"`. |
| `CommandResult` | `SearchHit & { kind, score, last_used_at, related_to?, quick_actions?, match? }`. |
| `CommandMatch` | Match diagnostic. Surface which field matched + its contribution. |
| `CommandRelated` | Cross-pillar related entity (used when the helper bar shows adjacent items). |
| `SearchIntent` | Discriminated union: `search` / `action` / `ai-summarize`. |
| `CommandMode` | `SearchIntent["kind"]`. |
| `CommandAnswer` | AI summary shape. Headline + themes + bullets + sources + confidence. |
| `SearchState` | Discriminated union: `idle \| searching \| results \| ai_summarizing \| ai_answer \| no_results \| error`. |
| `SEARCH_RANK_WEIGHTS` | Field-weighted scoring: title 0.45, subtitle 0.25, preview 0.15, category 0.05, breadcrumbs 0.10. |
| `SEARCH_RANK_RECENCY_HALF_LIFE_DAYS` | Recency decay — half-life 14 days, min clamp 0.5. |

`everything = () ⇒ discriminated union` is the rule: the palette owns one `SearchState`, never a tuple of (loading | data | error).

---

## Derivation surface (the search "brain")

Four pure modules consume upstream `SearchHit[]` + a query and return deterministic, lightweight value-objects.

| Module | Output |
| --- | --- |
| `derive-command-mode.ts` | Maps the raw omnibar string → `SearchIntent` discriminated union. Recognizes `>action`, `?question`, `@entity`, `#tag`, `/route`, plain search. |
| `derive-search-rank.ts` | Projects + re-ranks `SearchHit[]` into `CommandResult[]`. Field-weighted + recency decay + intent boost. Caps at 12. |
| `derive-search-state.ts` | Centralizes the palette's state-machine into a discriminated `SearchState`. |
| `derive-pillar-coverage.ts` | Aggregates how many results fall into each `SearchableKind` for the transparency strip. |

### Calibration anchors (the user-facing rules)

| Rule | Anchor | Effect |
| --- | --- | --- |
| Field weights | `title 0.45 / subtitle 0.25 / preview 0.15 / category 0.05 / breadcrumbs 0.10` | Title dominates the score. |
| Recency | half-life 14 days, clamp 0.5 | Fresh items rank higher; archived data still surfaces if the query matches. |
| Intent boost | `?` mode nudges `preview.length > 30`; `>` mode nudges `route/action`; `@`/`#` modes nudge matching kind/tag | Each prefix token lifts the relevant slice. |
| Result cap | 12 | The answer card has room + the omnibar never feels crowded. |
| MIN_SCORE | 0.04 | Drops weak matches so the omnibar stays quiet. |

Every stress case above is covered by `tests/lib/search/`.

---

## UI surface

| File | Role |
| --- | --- |
| `components/search/command-result-card.tsx` | Premium result card — title, breadcrumb, snippet, score badge, last-used timestamp, optional quick_actions row. |
| `components/search/command-answer-card.tsx` | AI summary — headline + themes + bullets + confidence label. |
| `components/search/command-intent-pill.tsx` | Mode indicator next to the omnibar — search / action / ai-summarize. |
| `components/search/command-empty-state.tsx` | Forward-moving empty state. "No results" surfaces parallel "Create [query]" actions. |
| `components/search/command-recent-queries.tsx` | Idle-strip recent query chips. |
| `components/search/command-pillar-coverage.tsx` | Index transparency strip — "Search covers N pillars today". |

### Existing foundation re-used (do NOT regress)

- `web/components/ui/command-palette.tsx` — the modal shell, `cmdk` roving focus, preview panel, hook bindings.
- `web/components/ui/command.tsx` — the `cmdk` primitives (`Command`, `CommandDialog`, `CommandInput`, `CommandList`, `CommandGroup`, `CommandItem`, `CommandSeparator`).
- `web/hooks/use-hotkeys.ts` — `mod+k` binding.
- `web/hooks/use-search.ts`, `use-search-collections.ts` — data hooks (recent, pinned, frequent, history, favourites).
- `web/lib/api/search.ts` — upstream `SearchHit` Zod contract + `defaultQuickActions` + `aiCommands` + `MOCK_SEARCH_INDEX` + `searchGlobal` mock.

---

## Routes

Modal-only — the foundational `<CommandPalette>` is already wired into the AppShell via `useGlobalUI`. When `/search` becomes a deep-linkable archive surface (see follow-on), it lives at `/search/archive`.

---

## Accessibility

- The intent pill carries `aria-label="Mode: <label>"` — assistive tech hears the mode shift.
- Every result card has `aria-label` summarizing the result + score (`Match score Fair match`).
- The confidence label is never colour-alone — paired with the descriptive sentence.
- The recent-query chips are real `<button type="button">` elements with focus rings.
- The "Voice coming soon" mic button (`gated by a future follow-on turn`) is marked `aria-disabled` and announced with `aria-describedby` for screen readers.

---

## Deferred

| Work | Status | Notes |
| --- | --- | --- |
| Wire live `use-search` hook to the new deriver layer | Deferred | The current `useSearch` returns upstream `SearchResponse`. Once the hub search endpoint lands, replace `deriveSearchRank` calls with `engine.rank(query, kind)` and the rest stays. |
| Voice input | Deferred | Add a microphone button to the omnibar footer that opens `SpeechRecognition`. Web Speech API browser support is uneven — keep the foundation mute-toggling friendly. |
| `/search/archive` route | Deferred | When to add: a recent-queries page with persisted history beyond `localStorage`. Reuse `SAMPLE_RECENT_QUERIES` for the foundation doc. |
| `>` action handler routing | Deferred | The verb is parsed correctly today; the action verb → href mapping happens in the AI commands + quick actions list. When the hub grows an action dispatcher, the parser stays. |
| Universal index purge controls | Deferred | Per-pillar opt-out from the universal index. Lives under `/memory/controls` once a hub endpoint lands. |
| Multi-step AI actions ("Plan my week") execution | Deferred | The omnibar pre-fills the chat composer via `/chat?prefill=…`. When a hub planner endpoint lands, the verb-to-execution wiring lands too. |

---

## Follow-on

| Work | Notes |
| --- | --- |
| `/search/archive` | Recent-queries page with persisted history beyond `localStorage`. Keeps the foundation muted until ship volume warrants the route. |
| Voice input | Microphone button + SpeechRecognition. Browser support uneven — keep mute-toggling friendly. |
| Per-pillar opt-out settings | Extend `/memory/controls` with a "Search includes…" surface — opt Memory in/out, opt Chat in/out, etc. Honors the privacy-first design rule. |
| Quick action dispatcher | Move `aiCommands`'s `?prefill=` pattern into a server action that runs prefill through the planner endpoint. Drops the chat-composer round-trip. |
| Universal index profiler | A dev-only panel that shows "Indexed N items across 5 pillars. P75 search latency: 14ms." Surface for the design review process. |
| Cross-language search | Once the i18n story lands, the field-weighted scoring spreads to multiple seeds. Reuses the same derivers. |
