# 07 — Decisions

ADR-style log of every architectural decision that locks in for the Orovi frontend. New entries append numbered and dated.

## ADR-FE-001 — Next.js App Router + TanStack Query

**Date**: 2026-07-28
**Status**: Accepted.

The Phase 1.1 analysis recommended a multi-platform split (Flutter tablet, SwiftUI iPhone, Remix web). Phase 1.2 observed that:

1. The user's "Tablet First" brief explicitly required TanStack Query and App Router — Next.js terminology with no equivalent in React Native or Flutter.
2. The browser's install footprint (Chrome on Android, Safari on iPhone) is the dominant case; only Screen Time / Family Controls features still warrant native iOS code.
3. A single web codebase collapses the maintenance cost of two native clients and one web client.

**Decision**: the entire client experience is a Next.js 15 App Router application. SwiftUI is reserved for iPhone-specific Screen Time entitlements that cannot ship as a web PWA.

**Tradeoffs**:

- + One repo, one CI, one set of tests.
- + TanStack Query + Zod + Radix standardise patterns across tablet and Family Portal.
- - WebKit's iOS Safari has known issues with `ReadableStream` long-lived subscriptions; mitigations ship in Phase 1.3.
- - Background Tasks API and FamilyControls require a native companion on iPhone — accepted as an opt-in native app.

## ADR-FE-002 — CSS-variable theme tokens, NOT Tailwind `dark:` variants

**Date**: 2026-07-28
**Status**: Accepted.

The default-shipped pattern across many shadcn-derived projects is `<div className="bg-white dark:bg-slate-900">`. Orovi commits to the alternative.

**Tokens live as CSS variables in `app/globals.css`. Tailwind utilities resolve to `hsl(var(--token))`. A theme swap is a `[data-theme="X"]` rule on `<html>`, not a thousand-component refactor.**

Phase 1.2 ships dark; light and hc are declared but inert. A future release enabling light mode changes one `<html class>` and one CSS variable block — no React diff.

**Tradeoffs**:

- + Theming is opt-in (one class) instead of opt-out (every `dark:` variant).
- + Studio / brand guidelines can update the token list once.
- - Slightly harder to override a single component's color (must reach in via `className`).

## ADR-FE-003 — Tablet-first geometry, 1024 px breakpoint

**Date**: 2026-07-28
**Status**: Accepted.

The Lenovo TB-8505F tablet runs Android 9 (API 28) with a 1280 × 800 native landscape resolution. The frontend's primary breakpoint is 1024 px, the failure points are 768 px (portrait) and 1280+ px (desktop family portal).

- `< 1024 px` — single-column stack; sidebar becomes a `<Sheet>` drawer behind a hamburger.
- `1024–1279 px` — sidebar persistent at 240 px width, content beside.
- `1280–1439 px` — sidebar widens to 280 px; content max-width 1440 px.
- `≥ 1440 px` — desktop Family Portal; content max-width 1440 px centred.

Mobile-portrait breakpoint is not the design target but does not break — the layout degrades to the same single-column stack.

**Tradeoffs**:

- + Zero futzing with desktop layouts we may never ship.
- + Tablet's specific affordances (44 dp touch, 1280 px wide) are the baseline, not a stretch goal.
- - Phase 1.3 must remember `md:` carries two meanings (sidebar opens AND content layout reflows).

## ADR-FE-004 — Radix UI for accessibility-critical primitives

**Date**: 2026-07-28
**Status**: Accepted.

Five primitives — Dialog, Sheet, Popover, DropdownMenu, Tooltip, Tabs, Slider, Switch, RadioGroup, Checkbox, Select, Label — are arguably harder to make a11y-correct than the rest of the design system. Most have focus-trap requirements, esc-to-close behaviors, aria-atomic semantics, or arrow-key navigation that is easy to forget.

**Decision**: use Radix UI for these primitives. Build on plain HTML for inputs and forms.

**Tradeoffs**:

- + A11y correctness is delivered with the package, not invented.
- + Bundle weight per dialog family ≈ 10 KB; acceptable.
- - Some duplication of keyboard handling between Radix and our hotkeys hook. Mitigation: `use-hotkeys` listens on `window` while Radix dialogs listen internally; conflict-free.

## ADR-FE-005 — Sonner over a custom toast implementation

**Date**: 2026-07-28
**Status**: Accepted.

A custom toast was considered and rejected — keyboard stacking, dismiss timing, and promise semantics are well-trodden surfaces where Sonner ships tested behaviour. Orovi ships a thin façade (`@/components/ui/toast-helpers.tsx`) so component code never imports sonner directly; the façade swaps to another library without changing call sites.

**Tradeoffs**:

- + Promise semantics ship out of the box.
- + 5 KB gzip, mature a11y.
- - A direct dependency on an external library; pinned via `package.json` and verified via Renovate in Phase 2.

## ADR-FE-006 — Class-variance-authority (CVA) for variant composition

**Date**: 2026-07-28
**Status**: Accepted.

`<Button>` needs `variant × size`. Tailwind classes alone overflow into a string-concatenation tower; CVA gives the variant matrix a type-safe runtime. Tailwind's `tailwind-merge` (called inside `cn`) resolves conflicting utilities to the last-write-wins call so consumer-supplied `className` props override ours cleanly.

**Tradeoffs**:

- + Variant matrix is a single CVA definition, grep-able.
- + Tailwind conflicts resolve without per-component `tailwind-merge` boilerplate.
- - CVA is one more dependency (≈ 4 KB gzip).

## ADR-FE-007 — `cmdk` for command palette and searchable selects

**Date**: 2026-07-28
**Status**: Accepted.

A command palette involves complex ARIA roles (`combobox`, `listbox`, `option`), arrow-key focus trapping, and scroll-into-view math. `cmdk` adds a small bundle cost and composes well with Radix Dialog. For the same reason, the `<Combobox>` primitive uses `cmdk` rather than a hand-rolled popover list.

**Decision**: use `cmdk` for the command palette foundation and for any searchable single-select that exceeds what Radix Select justifies.

**Tradeoffs**:

- + A11y-correct keyboard navigation out of the box.
- + Small bundle impact (~3 KB gzip).
- - One more external dependency; pinned in `package.json`.

## ADR-FE-009 — Global UI context for chrome state

**Date**: 2026-07-28
**Status**: Accepted.

The application shell needs to coordinate mobile sidebar, command palette,
and notification center state across disconnected components (topbar,
sidebar trigger, keyboard shortcut). Lifting state to a React context keeps
state minimal and avoids prop drilling through `AppShell`.

**Decision**: create `GlobalUIProvider` with `useGlobalUI` exposing open/close
methods for the three chrome surfaces.

**Tradeoffs**:

- + Centralized, predictable state for chrome interactions.
- + No prop drilling; command palette can be triggered from anywhere.
- - A context re-render reaches all consumers; with only three booleans the
  blast radius is acceptable. If it grows, split into smaller contexts.

## ADR-FE-010 — Client-side auth guard for Phase 1.4

**Date**: 2026-07-28
**Status**: Accepted (interim).

Next.js middleware cannot read `localStorage`, where the Phase 1.2/1.3
token lives. A server-side redirect requires either cookies or a
server-rendered session.

**Decision**: implement `RequireAuth` as a client component that hydrates
from `localStorage` and redirects to `/login` if no principal is found.
Replace with a server-side guard once auth migrates to HTTP-only cookies.

**Tradeoffs**:

- + Works with the existing localStorage session model.
- + Renders a loading state during hydration, avoiding a jarring redirect.
- - One frame of "checking session" before redirect; not ideal for security.

## ADR-FE-011 — In-app notification inbox layered over toast

**Date**: 2026-07-28
**Status**: Accepted.

Transient toasts alone are insufficient for notifications that the user
may need to act on later. A persistent inbox with read/unread state is
needed.

**Decision**: add `NotificationProvider` that maintains an array of
notifications and expose it through `<NotificationCenter>`. Sonner still
handles ephemeral toast feedback; the inbox handles durable notifications.

**Tradeoffs**:

- + Users can review missed notifications and deep-link to relevant pages.
- + Unread badge is always accurate relative to client state.
- - State is local until the backend notification endpoint ships.

## ADR-FE-008 — Static Tailwind class maps, not dynamic interpolation

**Date**: 2026-07-28
**Status**: Accepted.

`<Grid>` initially used `grid-cols-${n}` strings, and `<Show>` / `<Hide>` used arbitrary breakpoint classes like `min-[768px]:flex`. Both patterns bypass Tailwind's JIT purge and create multiple sources of breakpoint truth.

**Decision**: replace dynamic class interpolation with static lookup maps that reference only documented Tailwind classes. Breakpoints come from `theme.screens`; column counts are limited to 1–12.

**Tradeoffs**:

- + Classes are statically analyzable, purge-safe, and grep-able.
- + No runtime string concatenation means smaller bundles.
- - Adding an exotic column count requires updating the map, not passing a number.
