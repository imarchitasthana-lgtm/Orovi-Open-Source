# Knowledge system — design source of truth

**Audience:** UI engineers, designers, future contributors.
**Pillar:** `web/lib/knowledge/`, `web/components/knowledge/`, `web/app/(app)/knowledge/`.
**Mirror of:** the journal + goals + design-system docs in `docs/`.

The knowledge surface is **a personal second brain**, not a notes
app. The intelligence layer shipped in this turn upgrades the
capture → organise → connect → summarise flow so every note
contributes to a long-term picture of what the user knows.

---

## Design philosophy

A knowledge base in Orovi should never feel like a file manager.
The system owns four questions, every session:

1. What do I know?
2. How are my ideas connected?
3. What have I learned?
4. How can I apply this?

The dashboard answers the first three from a glance. The reader
(the note-detail view, deferred to a follow-on) answers the
fourth.

---

## Domain model

`web/lib/knowledge/types.ts` is canonical for the knowledge
intelligence layer.

| Type | Role |
| --- | --- |
| `Note` | A single captured thought — text / markdown / web clip / voice / image. |
| `NoteSourceKind` | One of 10 source kinds the dashboard renders as a glyph + label. |
| `Collection` | A homed group of notes. One of 8 canonical kinds; custom label supported. |
| `CollectionKind` | `school | business | programming | books | research | ideas | projects | personal_growth`. |
| `NoteConnection` | An edge in the knowledge graph — `elaborates | related | references | extends | contradicts`. |
| `NoteConnectionKind` | See above. |
| `KnowledgeInsight` | The coaching cue: severity, category, headline, body, optional CTA. |
| `KnowledgeCluster` | A topic graph: anchor note + cluster mates + plain-language rationale. |
| `NoteSummary` | Single-note AI: one_line + key_points + action_items + questions. |
| `KnowledgeHomeView` | Discriminated union for loading / ready / empty / error branches. |
| `KnowledgeEmptyState` | The four-variant composer for the dashboard's empty case. |

Discriminated unions are the rule: components never receive a
half-formed dataset.

---

## Derivation surface (the knowledge brain)

Four pure modules consume the note + collection stream and
return deterministic, lightweight value-objects.

| Module | Output |
| --- | --- |
| `derive-knowledge-insights.ts` | Ordered coaching cues. Orphan, weak_tag, stale, cross_collection, tag_dense, scope, growth. |
| `summarize-note.ts` | Single-note `NoteSummary`: one_line + key_points + action_items + questions. |
| `find-connections.ts` | `KnowledgeCluster[]` — implicit co-tag clusters + explicit-edge clusters, dedup, anchor selection. |
| `derive-empty-state.ts` | `KnowledgeEmptyState` — four forward-moving variants. |

### Calibration anchors

| Rule | Anchor | Effect |
| --- | --- | --- |
| Orphan | ≥1 note with zero tags AND null collection_id | `advisory` insight + deep-link to the orphan. |
| Weak tag | ≥1 homed note with ≤1 tag | `info` insight. |
| Stale | ≥1 note with updated_at ≥ 60 days AND last_viewed_at ≥ 60 days | `info` insight. |
| Cross-collection | ≥1 tag appearing in ≥3 collections | `info` insight + bridge-topic phrasing. |
| Tag-dense | ≥5 notes on a single tag | `info` insight + cluster hint. |
| Scope | Corpus ≥ 30 notes | `advisory` insight + monthly-review CTA. |
| Growth | ≥3 notes created in the last 7 days | `info` insight + rhythm copy. |

Every stress case above is covered by the unit tests in
`tests/lib/knowledge/`.

### Find-connections details

Signature: `findConnections(notes, now, connections?)`.

`findConnections` runs as a two-pass comp + dedup:

- Implicit clusters: notes that share ≥2 tags get grouped.
- Explicit clusters: the `NoteConnection[]` edges (future server
  pipeline or user-authored) are walked as an undirected graph.
- Both lists are deduplicated by `note_ids.sort().join("|")`,
  keeping the cluster with the highest strength.
- Anchor selection (`findAnchor`): oldest note wins by `ageDays`
  (`now - created_at`) with a small *×0.01* relation-count bonus
  so heavily-linked ancestors can tip ties. Predictable across
  re-renders.
- Output sorted by `strength` desc, ties broken by `id`.

### Summariser details

`summarizeNote(note)` returns:
- `one_line` — first sentence, capped at 240 chars.
- `key_points` — up to 4 subsequent sentences, each capped at 120.
- `action_items` — up to 2 sentences containing `/should|must|will|need to|TODO/` or bullet-style lines.
- `questions` — up to 2 sentences ending with `?`.

The summariser is deliberately conservative — when the body
reveals no structure the output is empty, not fabricated.

### Empty-state variants

Four variants cover every dashboard state. Each ships an
eyebrow + headline + body + a single CTA. Never "0 results".

| Variant | When |
| --- | --- |
| `blank` | 0 notes AND 0 collections. |
| `needs_homing` | notes > 0 AND collections = 0. |
| `early` | (a) notes > 0 AND notes ≤ 3 AND collections > 0; OR (b) `noteCount === 0 && collectionCount > 0` (empty collections awaiting). |
| `rhythm` | notes > 3 AND collections > 0; anchors on the most-recent title. |

---

## UI surface

| File | Role |
| --- | --- |
| `components/knowledge/note-card.tsx` | Single note tile — SourceLabel Badge, title, body preview, tag chips, collection chip. |
| `components/knowledge/collection-card.tsx` | Collection tile — colour dot + kind label + title + description + live note count. |
| `components/knowledge/insights-strip.tsx` | The dashboard's coach strip — hero card + grid; severity icon + text + colour redundantly. |
| `components/knowledge/index.ts` | Barrel re-export. |

### Routes

- `/knowledge` — **NEW** Knowledge Dashboard (this turn).
- `/knowledge/capture` — **NEW stub** this turn; calm coming-soon
  `EmptyState` so the dashboard's three CTAs (header, EmptyState,
  rhythm-fallthrough) never produce a 404. Full capture flow ships
  in a follow-on turn.
- `/knowledge/collections`, `/knowledge/collections/[id]` — **reserved**.
- `/knowledge/recent`, `/knowledge/[id]`, `/knowledge/graph`,
  `/knowledge/learn`, `/knowledge/timeline` — **reserved** for
  follow-on turns.

The dashboard reads as:

```
Header + counter + Capture CTA
Coach strip (top insights)
Recently created (4 most-recent notes)
Collections grid (every collection)
Connections Orovi noticed (top 3 clusters)
```

---

## Accessibility

| Surface | Contract |
| --- | --- |
| Note card title | Always a `<Link>`; arrow icon `aria-hidden`; tab-able. |
| Collection card kind label | Icon + text + colour (never colour-alone). The custom kind label is the visible text. `sr-only` repeats canonical kind for SR users. |
| Insights strip | Section `aria-label="Knowledge insights"`; severity badge carries icon + text + colour. |
| Empty state | `EmptyState` primitive renders `role="status"` + `aria-live="polite"`. |
| Capture CTA | Right-most primary; keyboard-reachable. |
| Cluster chip | Quote about why-these-cluster briefly visible; deep-link lives on the parent anchor. |

Motion-safe patterns:
- All hover translations use `motion-safe:` prefixes only.
- Reduced-motion users see static states.

---

## Empty / loading / error contract

| State | Surface |
| --- | --- |
| Loading | Reserved for `use-knowledge` landing; would render `<EmptyState eyebrow="Loading…">`. |
| Error | Reserved; would render `Card` + `role="alert"` + Retry. |
| Empty | `<EmptyState>` driven by `deriveKnowledgeEmptyState` — never "0 results". |
| Ready | The dashboard composites this turn ships. |

No state ever says "No notes." All empty copy is forward-moving.

---

## Privacy contract

The dashboard renders notes + collections + connections, never
their privacy metadata. Orovi's privacy model is owned by
`lib/api/knowledge.ts` once it ships; the dashboard composites
will swap the import without UI change.

When the privacy surface lands, the contract is:
- Every note has an explicit Delete affordance.
- Every connection can be hidden via the connection panel.
- Export + storage controls live at `/knowledge/settings`
  (follow-on).

---

## Consistency audit snapshot

| Surface | Status |
| --- | --- |
| Domain types | `web/lib/knowledge/types.ts` exported via `@/lib/knowledge`. |
| Pure derivations | New — these are the standard. |
| Composites | Reuse `Badge`, `Button`, `Card`, `EmptyState`, `PageHeader`, `Container/Section/Stack` from the design system. |
| Visual restraint | All animations motion-safe colour/opacity only. |

No regressions to other pillars.

---

## Cuts (deferred to follow-on work)

| Spec item | Status | Why |
| --- | --- | --- |
| Server-side knowledge API + `use-knowledge` hook | Deferred | Backend hasn't shipped `/api/v1/notes`. Dashboard reads SAMPLE_NOTES today; swap to live data without touching components. |
| NL knowledge search | Deferred | Server-bound. Future deriver `nl-knowledge-search.ts` composes the same query. |
| Knowledge graph physics layout | Deferred | Graph view ships when `derive-graph-layout.ts` derives a force-directed layout from the cluster stream. |
| Learning Mode deck generator | Deferred | Server-bound (the AI tutor needs conversation history). |
| Knowledge timeline | Deferred | `derive-timeline-growth.ts` ships with the timeline surface. |
| Document viewer + annotations | Deferred | Front-end rich-text rendering is a multi-component surface; scoped to a future turn. |
| Capture flow (`/knowledge/capture`) | Partial — stub in this turn | Multi-step UX ships in a follow-on; the reserved stub renders a calm coming-soon `EmptyState` so the dashboard never 404s. |
| Privacy control surface | Deferred | Backend flags not in scope. The cluster panel already exposes deep-links for connection ownership. |

---

## Follow-on work

- **NL knowledge search**: a `nl-knowledge-search.ts` deriver that
  parses "my notes about X" into a filter + scope. The query
  shape is already in the barrel so the API client can swap
  inputs without touching the UI.
- **Graph view**: `web/app/(app)/knowledge/graph/page.tsx` +
  components/knowledge/graph-view.tsx — renders clusters as
  nodes and `NoteConnection` edges as ribbons.
- **Learning Mode deck**: components/knowledge/learning-card.tsx
  fed by `derive-learning-deck.ts` (summaries → flashcards).
- **Knowledge timeline**: components/knowledge/timeline-list.tsx
  fed by `derive-timeline-growth.ts`.
- **Cross-pillar connections**: when goals / tasks / journal ship
  their `[id]` routes, note-card deep-links will resolve to
  real source surfaces.

---

**A knowledge base in Orovi should feel like a private advisor
who has read every page the user has saved.**
