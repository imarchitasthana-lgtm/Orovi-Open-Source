# Orovi — Settings Source of Truth

> Layer: 14 — Settings Control Center
> Owner: `web/app/(app)/settings/**`
> Last revised: 2026-07-29

The 14th Orovi meta-layer turns the former "flat sidebar of 18 routes" into a single premium control panel with a real **Overview** home, a registry-driven search bar, a closed-set 8-category taxonomy, and a 4-tile status grid.

## What the user sees

```
┌─ Settings workspace ──────────────────────────────────────────────┐
│ ┌─ Overview (status grid) ─┐                                       │
│ │ AI core │ Sync │ Storage │ This device │                        │
│ └──────────────────────────┘                                       │
│ ┌─ Find a setting ──────────────┐  (registry-driven search)       │
│ └───────────────────────────────┘                                  │
│ ┌─ All categories (2-col grid) ─┐                                  │
│ │ Personalization · AI · Productivity · Notifications ·           │
│ │ Privacy & Data · Security · Devices & Sync · About & Advanced   │
│ └───────────────────────────────┘                                  │
│ Footer: "Changes are saved automatically" + "Open classic layout" │
└───────────────────────────────────────────────────────────────────┘
```

Sidebar (left rail) is now **Overview + 8 grouped sections** instead of a flat list.

## Architecture

| Concern | File | Closed-set? |
|---|---|---|
| Category grammar | `lib/categories.ts` | `SettingsCategoryId` (8 values) |
| Registry | `lib/registry.ts` | `SETTINGS_ITEMS` + `validateRegistry()` |
| Status derivations | `lib/status-grid.ts` | `SettingsStatusKey` (4 values) |
| Sidebar grouping | `components/settings-sidebar.tsx` | reads from categories + registry |
| Status tiles | `components/settings-status-tile.tsx` | `StatusTone` (4 values) |
| Category cards | `components/settings-category-card.tsx` | renders itemsForCategory |
| Search | `components/settings-search-bar.tsx` | reads `settingsSearch()` |
| Home | `home/settings-home-client.tsx` | composes the above |
| Legacy entry | `page.tsx` redirects to `/settings/home` | — |

### Boundaries

- One closed-set grammar for `SettingsCategoryId` — adding a category is a union extension.
- One closed-set grammar for `StatusTone` — adding a tile state is a union extension.
- One closed-set grammar for `SettingsStatusKey` — adding a tile is a union extension.
- Registry items bound at module load; orphan / dangling references are a programmatic error.
- Status tiles are pure derivations from `StatusTileInputs` — no React hooks.

### Invariants

1. `validateRegistry()` returns `{ ok: true }`. Any change to `lib/categories.ts` or `lib/registry.ts` must keep this invariant.
2. Every `SETTINGS_CATEGORIES` entry has at least one `itemIds` entry that points at a real registry item.
3. Every status tile carries a `href` under `/settings/`.
4. `SETTINGS_CATEGORIES` has exactly 8 entries — counted once on every render of `SettingsHomeClient` via the registry smoke test.

## Routing

- `/settings` — meta-index redirect → `/settings/home`.
- `/settings/home` — Overview (this work).
- Existing sub-routes (`/settings/profile`, `/settings/appearance`, ..., `/settings/about`) all retain their original paths. The sidebar groups them by category and `/settings/home` shows the at-a-glance overview.

## What was deliberately *not* changed

- The trust center (`/settings/trust`) keeps its tabbed surface — Privacy & Data category links to it.
- `/memory/personality` remains the canonical personality editor. The AI category card deep-links there.
- `notifications` is a single surface (no split) — it's a low-volume page.
- The `/inbox/settings` route stays as the inbox card.

## Validation hooks

| Test | File |
|---|---|
| Category taxonomy shape | `tests/app/settings/lib/categories.test.ts` |
| Registry binding + search | `tests/app/settings/lib/registry.test.ts` |
| Status grid tone semantics | `tests/app/settings/lib/status-grid.test.ts` |
| StatusTile component | `tests/app/settings/components/settings-status-tile.test.tsx` |
| CategoryCard component | `tests/app/settings/components/settings-category-card.test.tsx` |
| SearchBar component | `tests/app/settings/components/settings-search-bar.test.tsx` |
| Home dashboard | `tests/app/settings/home.test.tsx` |
| Legacy redirect | `tests/app/settings/page.test.tsx` |

## When to extend

| New requirement | Touch this file |
|---|---|
| Add a settings sub-route | `lib/registry.ts` (single entry) + `lib/categories.ts` (itemIds) |
| Add a new category | `lib/categories.ts` (extend union + add entry) |
| Add a status tile | `lib/status-grid.ts` (extend union + add derivation) |
| Restyle the category card | `components/settings-category-card.tsx` only |
| Change sort order | `lib/categories.ts` declaration order |

## Open follow-ups

- Wire live `useOnline`, `useDeviceProfile`, and a real `lastSyncIso` from the provider layer into `SAMPLE_STATUS_INPUTS`. The client composition is already keyed by inputs, so this is a one-prop swap.
- Promote `SettingsStatusTile.value` from a string to a small typed `StatusValue` discriminated union so tone-tile vs detail-tile can diverge cleanly in Phase 2.
- Replace `validateRegistry()` warn-with-throw pattern with a build-time codegen step that emits a typed `lib/registry.gen.ts` from the categories declaration.
