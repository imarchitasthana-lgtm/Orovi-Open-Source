# Personalization — source of truth

**Meta-layer:** 16th cross-cutting layer
**Scope:** Dashboard widget framework, multi-workspace management, AI-generated layouts, drag-and-drop, persistence, marketplace-ready extension points.

This document is the design contract. Adding a widget kind,
adding a workspace preset, or extending the framework's
behaviour is a change to the closed-set grammars below — please
update this file alongside the registry.

---

## Closed-set grammars

The framework exposes five closed-set grammars. Each is a
`const` array with a corresponding union type so unhandled
values become compile-time errors.

| Grammar        | Values                                                                                       | Lives in                |
|----------------|----------------------------------------------------------------------------------------------|-------------------------|
| `WidgetKind`   | `today_focus`, `ai_insight`, `smart_metrics`, `active_areas`, `recent_activity`, `journal_recent`, `calendar_upcoming`, `goals_progress`, `memory_important`, `quick_actions` | `lib/widgets/types.ts` |
| `WidgetSize`   | `compact`, `standard`, `hero`, `wide`                                                        | `lib/widgets/types.ts`  |
| `WidgetPriority` | `low`, `normal`, `high`, `spotlight`                                                      | `lib/widgets/types.ts`  |
| `WorkspacePreset` | `morning`, `deep_work`, `study`, `business`, `creative`, `personal_growth`, `custom`      | `lib/widgets/types.ts`  |
| `DataSource`   | `tasks`, `journal`, `goals`, `calendar`, `knowledge`, `memory`, `focus`, `projects`, `analytics`, `ai` | `lib/widgets/connections.ts` |

Adding a new value is two changes: append to the array and
add the new union member to the corresponding TS type. The
reducer's event union is also closed-set (`DashboardEvent`),
making the reducer total.

---

## Reducer invariants

The reducer (`reduceDashboard`) upholds three invariants — tests
in `web/tests/lib/widgets/reducer.test.ts` pin them.

1. **Non-empty workspace list.** `REMOVE_WORKSPACE` is a no-op when
   the list has only one workspace. The user always has at least
   one dashboard to land on.
2. **Active workspace is real.** `SET_ACTIVE` with an unknown id is a
   no-op. `sanitize()` recovers corrupt persisted state by
   falling back to the first workspace or the default.
3. **Widget ids uniquely resolve.** `ADD_WIDGET` dedupes; `sanitize`
   drops duplicates and unknown kinds on INIT / IMPORT.

Schema versioning is a single integer (`DashboardState.schemaVersion`,
initially 1). Future migrations chain in `lib/widgets/persistence.ts`.

---

## State machine

`DashboardEvent` is the 14-event union:

```
INIT | SET_ACTIVE | ADD_WORKSPACE | RENAME_WORKSPACE |
REMOVE_WORKSPACE | ADD_WIDGET | INSERT_WIDGET_AT |
REMOVE_WIDGET | MOVE_WIDGET | RESIZE_WIDGET | SET_PRIORITY |
SET_WIDGET_VISIBILITY | TOGGLE_EDITING | RESET_WORKSPACE |
IMPORT_LAYOUT
```

`reduceDashboard` is total over the union — TypeScript ensures
every case is implemented. Adding a new event is a one-line
addition; reviewers look for missing default arms.

---

## Registry & connections

`WIDGET_REGISTRY` (10 entries) maps each `WidgetKind` to a label,
description, icon, supported sizes, default size, default
priority, default position, workspace presets it ships in, and
search keywords. Concrete renderers live in
`components/dashboard/widgets/index.ts` — adding one is three
changes:
1. Append to `WIDGET_KINDS` and the registry.
2. Add the renderer component to the renderers registry.
3. Register the new kind's data dependencies in
   `WIDGET_CONNECTIONS` so the system can route suggestions.

---

## AI suggestion engine

`buildWorkspaceDraft(prompt)` is deterministic — the classifier
returns one of six presets from a hand-curated keyword table.
Phase-2 will swap the build step for a streamed model; the
component shape stays the same. The classifier is honest about
capability: it explicitly notes the prompt is a template
selection, not a generative response.

`buildCustomWorkspaceDraft(name, kinds)` skips the classifier and
assembles a draft directly. Marketplace plugins can use it too.

`deriveAdaptations(input)` is a Phase-1 smart-adaptation helper —
it flags widgets that haven't been interacted with recently. The
dashboard surfaces the list; the user approves each change via
the menu before the reducer applies it.

---

## Persistence

`localStorage` with schema versioning. Server renders the
default state; client hydrates on `useEffect`. Corrupt JSON,
missing JSON, and non-object JSON all return the default state.

The default is registered in `lib/widgets/reducer.ts`
(`createInitialDashboardState`). Cross-tab updates are out of
scope for this layer (single-tab editing is the existing
contract from `useLocalStorage`).

---

## Drag-and-drop

`useDashboardDrag` owns per-widget drag state. Three activation
paths:
- **Pointer** — captures pointer, snaps to column on release.
- **Keyboard** — Space / Enter to lift, arrow keys to step,
  Space / Enter again to drop, Escape to cancel.
- **Programmatic** — `commit(col)` for future "Move left/right"
  buttons without pointer events.

The hook reads the live `columnWidthPx` from the grid root
(`data-grid-root="true"` attribute). It never touches the
reducer directly — the consumer wires `onCommit` to
`helpers.moveWidget`.

Reduced-motion is respected automatically: drag handlers don't
emit motion commands; visual affordances are `motion-safe:`-
gated in the components.

---

## Workspace presets

The six narrative presets (`morning | deep_work | study | business |
creative | personal_growth`) each have a copy fingerprint
(headline + subhead). Renaming a workspace promotes it to the
`custom` preset — the system respects users who diverge from the
template.

---

## Accessibility commitments

- Every interactive element is keyboardable.
- Drag handle exposes `aria-grabbed` (true while dragging / lifted).
- Edit-mode lives behind a `role="switch"` toggle with
  `aria-checked`.
- Grid is `role="grid"` with `aria-rowcount` / `aria-colcount`.
- Each widget is `role="region"` with a stable `aria-label`.
- Workspace list uses `aria-current="page"` on the active tab.
- Reduced-motion: pointer-events only, no decorative animation
  on drag/snap.
- High contrast: tone rings + status colour are layered so the
  UI never relies on colour alone.

---

## Marketplace extension points

Plugins register widgets via `registerWidgetPlugin`. Three rules:
- Plugin widget kinds MUST start with `ext:` so the routing
  layer can distinguish them from first-party ids.
- Plugin kinds MUST NOT collide with first-party kinds.
- Plugin installs are scoped to the device; uninstalls cleanly
  remove the kind from the merged registry.

`fingerprintPlugin` returns a content hash the future trust list
will use to verify tampering. Phase-2.

---

## Test coverage

| File                                          | Contract                                                                                |
|-----------------------------------------------|-----------------------------------------------------------------------------------------|
| `tests/lib/widgets/reducer.test.ts`           | 14-event reducer invariants + sanitization                                              |
| `tests/lib/widgets/grid.test.ts`              | Column budget, snap math, clamp, validation                                            |
| `tests/lib/widgets/persistence.test.ts`      | Hydration safety, schema migration, corruption recovery                                 |
| `tests/lib/widgets/ai-suggestions.test.ts`    | Classifier accuracy, draft builder, custom override, adaptations                        |
| `tests/lib/widgets/marketplace.test.ts`       | Plugin install/uninstall, kind prefix, collisions, fingerprint                          |
| `tests/components/dashboard/widget-add-menu.test.tsx` | Closed-set picker behaviour, escape dismiss, exclude grouping                |
| `tests/components/dashboard/widget-shell.test.tsx`    | Chrome rendering, menu size/priority/hide/remove callback chain             |

---

## Follow-up improvements (suggested)

1. Wire `useDashboardState` to TanStack Query so workspace
   changes survive a multi-device sync (current scope: single
   device, localStorage only).
2. Streamed AI layout generation — replace the deterministic
   classifier with `lib/api/ai/draft-layout` while keeping the
   same `WorkspaceDraft` shape so the UI doesn't change.
3. Plugin permissions — extend `WidgetPlugin` to declare
   `permissions: readonly DataSource[]` and surface them in the
   marketplace picker.
4. Marketplace discoverability — `/dashboard/workspaces/marketplace`
   route enumerates installed plugins with their content hashes.
