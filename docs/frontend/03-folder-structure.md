# 03 — Folder Structure

Every folder exists for a specific reason. If a new file does not fit any of these slots, propose a new folder (and an ADR) rather than dumping it somewhere convenient.

## `web/`

The Next.js monorepo. Lives at the repo root next to `hub/`. No code outside the `web/` package should import from `web/` — the hub remains unchanged.

## `web/app/`

Next.js App Router. Required files:

- `layout.tsx` — root provider stack + fonts + global CSS import. Mount provider tree exactly once; do not create per-route provider trees.
- `globals.css` — Tailwind directives + CSS-variable design tokens + base/component layers.
- `error.tsx` — required by App Router. Pairs with `<ErrorBoundary>` for in-component rendering errors.
- `not-found.tsx` — required by App Router. 404 surface.
- `loading.tsx` — required by App Router. Whole-layout fallback.

Route groups:

- `app/(app)/` — authenticated chrome (topbar + sidebar).
- `app/(auth)/` — minimal centered hero for sign-in flows.

A page is a default-exported component. Route params come via the page `props` argument (`{ searchParams, params }` in Next 15).

## `web/components/providers/`

Each provider is a separate file exported as a named React component. `index.tsx` composes them in order.

- `theme-provider.tsx` — `next-themes` wrapper; binds `data-theme` attribute.
- `global-ui-provider.tsx` — chrome state (mobile sidebar, command palette, notification center).
- `notification-provider.tsx` — in-app notification state.
- `query-provider.tsx` — TanStack Query client factory + `<QueryClientProvider>`.
- `auth-provider.tsx` — local Principal holder; stubs sign-in / sign-out until `/auth/me` lands.
- `toast-provider.tsx` — sonner `<Toaster>` with theme tokens.

Import the `AppProviders` aggregator from `@/components/providers`. Do not import individual providers unless you have a very good reason.

## `web/components/ui/`

The design-system primitives. **Two rules**:

1. Every file here must be feature-agnostic. If a primitive knows about tasks or journal, it does not belong.
2. Always export from the barrel `@/components/ui`. Feature code imports from the barrel — never from a specific file. This keeps the dependency surface grep-able.

Categories of primitives (the full inventory is in [`04-components.md`](./04-components.md)):

- **Forms**: Button, Input, Label, Textarea, Checkbox, Switch, RadioGroup, Select, Slider, Field, Form.
- **Surfaces**: Card family, Dialog (with Sheet), Popover, DropdownMenu, Tooltip, Tabs, Accordion.
- **Feedback**: Skeleton family, EmptyState, LoadingState, ErrorState, InlineError, ErrorBoundary, Progress.
- **Display**: Badge, Avatar, Separator, Progress.

## `web/components/layout/`

Application-shared layout primitives — the things every feature uses but which are not "design sysem" because they bring application meaning:

- `app-shell.tsx` — topbar + sidebar + content.
- `topbar.tsx` — sticky header.
- `sidebar.tsx` — left rail.
- `nav-link.tsx` — Next-aware `<a>` with `aria-current="page"`.
- `container.tsx` — max-width-1440 wrapper.
- `section.tsx` — vertical-rhythm `<section>`.
- `grid.tsx` — responsive CSS grid.
- `stack.tsx` + `inline.tsx` — flex column / row with typed gap scale.
- `spacer.tsx` — `flex: 1` companion for justify-between.
- `responsive.tsx` — `<Show>` / `<Hide>` helpers that flip below a given breakpoint.
- `active-indicator.tsx` — sibling-detector dot for the active sidebar item.

The compound pattern (`Topbar.Brand`, `Topbar.Slot`) is OK for topbar sections because each slot has a clear role.

## `web/hooks/`

Reusable client-side React hooks. Each hook is in its own file. Hooks MUST NOT import from `components/`. The reverse is also true to avoid cycles.

Place hooks here when:

1. The hook does not depend on a specific feature.
2. The hook is consumed by two or more features.

If a hook is feature-scoped, it lives in a `hooks/` folder inside the feature's domain. (Phase 1.3 introduces `app/(app)/calendar/hooks/use-calendar.ts` — same pattern, smaller scope.)

## `web/lib/`

Pure (or near-pure) code that is not a hook.

- `lib/utils/` — `cn`, `date`, `format`, `number`, `id`. No React, no DOM, no env reads.
- `lib/validation/` — Zod schemas for the network envelope and common shapes.
- `lib/api/` — `apiCall`, `ApiError`, `createQueryClient`, `queryKeys`. The `api/client.ts` is the only place `fetch` is used.
- `lib/auth/` — `principals` types and `session` browser storage.

## `web/config/`

Read once at module load. Never reads DOM. Never reads env twice in different places.

- `env.ts` — validated environment reader and the only file that imports `import.meta.env`.
- `site.ts` — branding metadata.
- `tokens.ts` — JS-side mirror of the CSS tokens (handy for debugging, NOT authoritative).

## `web/styles/`

Reserved for component-level CSS or fresh token sheets that cannot live in `globals.css`. Phase 1.2 ships an empty directory.

## `web/types/`

Cross-cutting ambient type augmentations.

- `env.d.ts` — augment `ImportMetaEnv` so the env is fully typed.
- `api.d.ts` — Orovi envelope + error-code union.

Type files are not for domain models. Domain models live next to the code that uses them.

## `web/tests/`

Tests mirror the source tree:

- `tests/lib/utils/` mirrors `lib/utils/`.
- `tests/lib/validation/` mirrors `lib/validation/`.
- `tests/hooks/` mirrors `hooks/`.
- `tests/components/` mirrors `components/`.

A test file's path SHOULD tell you which file in `web/` it covers.

## What does NOT belong here

- `web/pages/` — never. App Router only.
- `web/styles/` as the place to dump one-off CSS classes — use a Tailwind utility or a token.
- `web/utils/` (top level) — there is no top-level utils folder; everything lives in `lib/`.
