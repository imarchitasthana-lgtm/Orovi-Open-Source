# 02 — Architecture

This document captures the **frontend-only** architecture for Orovi. The hub's own architecture lives in `../Architecture.md`; we honor its choices (envelope, ADR-007; NDJSON streaming, ADR-012; Principal abstraction, ADR-006) rather than re-deriving them.

## 1. Topology

- **Framework**: Next.js 15 App Router with React 19. Server Components are the default; client islands wrap any interactive surface.
- **Build output**: `output: "standalone"` from `next.config.ts` so a tablet kiosk can ship the bundle without a Node runtime.
- **Language**: TypeScript with `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`. No `any` is permitted at any level — ESLint errors on `@typescript-eslint/no-explicit-any`.
- **Styling**: Tailwind 3.4 with a CSS-variable theme layer; `darkMode: ["class", '[data-theme="dark"]']`. No `dark:` Tailwind variants; tokens swap.
- **Form runtime**: Phase 1.3 will wire `react-hook-form` + Zod resolver; the foundation ships a stateless `<Form>` scaffold.

## 2. Provider stack

`web/app/layout.tsx` mounts the providers once. Per-route layouts MUST NOT duplicate them.

```
<ErrorBoundary>                       app/error.tsx falls back here
  <ThemeProvider>                     next-themes, data-theme attribute
    <QueryProvider>                   TanStack Query client, singleton
      <AuthProvider>                  holder for Principal + sign-in/out
        <ToastProvider>               sonner With Toaster
          {children}
```

The order is deliberate. Theme sets `data-theme` before any consumer paints; Query is created lazy-once so a useState in a child doesn't see a `null` client; Auth sits below Query so future useAuth-dependent queries can react; Toast mounts a portal above everything.

## 3. Query management

`@tanstack/react-query@5`. Defaults:

- `retry(max(3))` on `ApiError` whose `category === "RETRIABLE"`. `AUTH` and `CLIENT` errors stop at the first failure.
- `retryDelay` = bounded exponential (`1000 * 2**attempt`, capped at 8 s).
- `staleTime` = 30 s; `gcTime` = 5 min.
- `refetchOnWindowFocus` = true; tablets refocus often and dashboards need to feel alive.
- `refetchOnReconnect` = true; eventually we will use this for the outbox-style write queue.

Devtools (`@tanstack/react-query-devtools`) only mount in development. The bundle stays clean in the standalone production build.

## 4. API client

`web/lib/api/client.ts` exposes `apiCall<T>({ path, method, body, schema, signal })`. Every call:

1. Resolves a base URL from `NEXT_PUBLIC_HUB_URL` (or `HUB_INTERNAL_URL` rewrite when configured).
2. Generates a 32-char hex `X-Request-Id` per call (or accepts an inbound id for retry chaining).
3. Issues `fetch` with `credentials: "include"` so a Supabase session cookie flows through.
4. Parses the response via a Zod-typed success envelope. Failure envelopes throw an `ApiError` with a stable `code`, a category (`RETRIABLE | AUTH | CLIENT`), and the upstream `details`.
5. Retries once on RETRIABLE errors so a single cold-start burst does not flicker the UI.

`fetchRaw` is exported alongside for the AI streaming path — NDJSON endpoints cannot go through Zod-on-the-frame because each line is its own chunk.

## 5. Auth lifecycle

The hub accepts both Supabase user JWTs and hub device JWTs (ADR-006). The browser side has:

- `lib/auth/session.ts` — `readToken`, `writeToken`, `clearToken`, `readPrincipal`, `writePrincipal`, `authHeader` (synchronous, browser-only).
- `components/providers/auth-provider.tsx` — React context wrapping the same functions. Mirrors the localStorage state so consumers render without waiting for the Query layer.

The AuthProvider is a Phase 1.2 stub: it can sign in / sign out, but it does not yet call `/auth/me` on mount. The `/auth/device-register` round-trip lands in Phase 1.3 once a real Supabase project is wired up. Until then, the rest of the app reads `principal === null` and routes show the signed-out chrome.

## 6. Server-side rendering & Suspense

Every page in `app/(app)/**` is a server component. Data is fetched through TanStack Query on the client; the initial server render is the chrome (topbar, sidebar, splash cards). When a route needs to fetch on the server (e.g. for SEO on the Family Portal landing), `app/loading.tsx` and a `loading.tsx` per route surface the typed `<LoadingState>` skeleton.

Streaming SSR for the AI chat surface lands in Phase 1.3 — the route uses the `ReadableStream` body and the `<ChatStreamChunkOut>` from the backend.

## 7. Performance budget

| Metric | Target | Hard ceiling |
| --- | --- | --- |
| First contentful paint (tablet kiosk) | ≤ 1.0 s | 2.0 s |
| Interactivity time | ≤ 1.2 s | 2.5 s |
| Idle CPU (home dashboard idle) | < 1% | < 3% |
| Bundle size (initial route) | ≤ 110 KB gzip | 150 KB gzip |

Strict budgets mean lazy-load anything not on the home screen. The Topbar / AppShell components are static-imported; the command palette, the chart library, and the drag-and-drop helper are `next/dynamic`-loaded when first needed.

## 8. Observability

- `X-Request-Id` propagates from the browser into the hub's logs. The middleware echoes whatever we send; on retry we send the SAME id so the breadcrumb chains.
- `currentRequestId` (from the hub) is the server-side key. The browser generates a fresh id per call.
- Structured logging parity with `structlog.contextvars` — a Phase 1.4 stretch could mirror the request id into the browser console for `?debug=true` sessions.

## 9. Feature flag surface

`NEXT_PUBLIC_FEATURE_FLAGS` is a JSON map of `string -> bool` parsed at boot. The `flag("name")` helper returns the bool, defaulting to false. Feature pages opt-in via `if (flag("dark-mode-hex-tool"))`. Phase 1.2 ships an empty flag map; real flags land alongside their features in Phase 1.3.

## 10. Environment reader

`web/config/env.ts` reads `process.env` (Next.js standard) at module boot. It exposes typed fallbacks for development and throws no runtime errors when keys are missing, preferring safe defaults. Do not use `import.meta.env` in this project; Next.js does not populate it.

## 10. Application shell (Phase 1.4)

`web/components/layout/app-shell.tsx` owns the permanent chrome:

- **Topbar** — sticky header, brand, search trigger, notification bell.
- **Sidebar** — persistent on `md` and up; rendered inside a `<Sheet>`
  drawer on smaller viewports.
- **Main** — scrollable content area with `id="orovi-main"`, the skip-link target.

The shell reads its chrome state from `GlobalUIProvider`:

- `isMobileSidebarOpen` / `openMobileSidebar` / `closeMobileSidebar`
- `isCommandPaletteOpen` / `openCommandPalette` / `closeCommandPalette`
- `isNotificationCenterOpen` / `openNotificationCenter` / `closeNotificationCenter`

Navigation is data-driven by `web/config/navigation.ts` and rendered with
`<NavGroup>`, `<NavSection>`, and `<NavItem>`.

## 11. Routing and auth guards (Phase 1.4)

Phase 1.4 uses a client-side guard (`web/components/auth/require-auth.tsx`)
because tokens live in `localStorage`. The guard is wired into
`app/(app)/layout.tsx` so every route in the `(app)` group is protected.
When auth migrates to HTTP-only cookies, the guard can be replaced by a
server redirect in `app/(app)/layout.tsx`.

The guard renders a loading state while the auth store hydrates, then
redirects to `/login` if no principal is found.

## 12. Command palette (Phase 1.4)

A global `Cmd+K` / `Ctrl+K` command palette built on the existing `cmdk`
primitive. State lives in `GlobalUIProvider`; navigation commands push
via Next.js router.

## 13. Notification infrastructure (Phase 1.4)

`NotificationProvider` holds a local inbox of `{ id, type, title, message,
read, createdAt, href }`. The `<NotificationCenter>` renders a topbar bell
with an unread badge and a popover inbox. Phase 2 will replace the local
state with server-pushed notifications.

## 14. Error and loading experience (Phase 1.4)

`web/components/ui/error-states.tsx` maps `ApiError` categories to concrete
UI states: `OfflineState`, `TimeoutState`, `PermissionState`,
`RateLimitState`, and `ApiErrorState`. `web/components/ui/loading-states.tsx`
provides `PageLoading`, `SectionLoading`, `SkeletonCard`, and `SkeletonList`.

## 16. Trust & Privacy Center

The Trust & Privacy Center is a first-class settings workspace at
`/settings/trust`. It is not a single page; it is a tabbed client surface
that groups privacy concerns by user intent.

### 16.1 Data model

- `web/lib/api/privacy.ts` owns the contract:
  - `AIMemory` — what the AI remembers, including source, dates, importance,
    and rationale.
  - `PrivacyPreferences` — feature-level toggles (memory master switch,
    per-domain memory, incognito, temporary chat).
  - `DataDashboard` — counts and links for every data category the user
    stores in Orovi.
  - `ExportRequest` / `ExportFormat` — user-initiated data export shape.

The module ships with an in-memory mock store so the UI is fully interactive
while backend endpoints (documented as B-102) are implemented.

### 16.2 UX partitions

The tabbed layout in `trust-center-client.tsx` separates:

1. **Overview** — plain-language explanation of stored vs non-stored data.
2. **AI Memory Center** — CRUD surface for memories (search, filter, edit,
   delete, disable similar).
3. **Memory Controls** — toggles that govern what Orovi is allowed to
   remember.
4. **Data Dashboard** — inventory of account data with counts and deep
   links.
5. **Export Data** — format selection and simulated download for each data
   category.
6. **Delete Data** — scoped deletion with typed confirmation and clear
   consequence text.
7. **AI Transparency** — "What Orovi Knows" with per-item rationale and
   remove actions.
8. **Privacy Modes** — preset combinations of controls (Standard, Private,
   Memory Disabled, Future Local AI, Future Offline).
9. **Permissions Center** — browser/device permission status and revocation.

### 16.3 Security and privacy constraints

- Every destructive action requires typed confirmation (`DELETE`) to reduce
  accidental data loss.
- No mock data is persisted across reloads; the in-memory store resets on
  every page load so developers do not mistake it for production persistence.
- The real endpoints must enforce ownership, audit logging, and soft-delete
  where appropriate (see Backend Feedback B-102).

## 17. Data Ownership Center

The Data Ownership Center (`/settings/data-ownership`) extends the Trust &
Privacy Center by exposing where each category of user data lives and letting
users change that location when the implementation supports it.

### 17.1 Domain model

- `StorageLocation` — `local`, `cloud`, `local_and_cloud`, `not_stored`,
  `device_only`.
- `StorageCategory` — metadata for a data category, including its current
  location, supported locations, item count, and size.
- `StoragePreferences` — user-selected location for each category.

These types live in `web/lib/api/privacy.ts` alongside the existing privacy
API so that ownership, trust, and privacy stay in a single domain module.

### 17.2 API contract

The current implementation uses an in-memory mock. Backend feedback items
B-113 and B-114 document the real endpoints needed:

- `GET/PUT /api/v1/users/me/preferences/storage`
- `GET /api/v1/users/me/data-ownership`

Per-category export and deletion are documented in B-115 and B-116.

### 17.3 UX architecture

- The client loads `listStorageCategories()` and `getStoragePreferences()` in
  parallel.
- The category list is rendered as rows; each row exposes the current location,
  a location selector, and export/delete actions.
- Changes are optimistic but roll back to the server response on error.
- AI memory is treated as any other data category and links back into the
  Trust & Privacy Center for fine-grained memory management.

## 15. Phase 1.2 decisions explicitly NOT made

- No command palette — that's a Phase 1.3 feature.
- No offline cache or service worker — Phase 2.
- No analytics / telemetry — privacy promise from the SRS (`docs/phase-0/01-srs.md § 2.4`); ask before shipping a third-party SDK.
- No graph data viz library — chart primitives are P2 in the roadmap.
