# Orovi — Frontend Feature Inventory

**Scope:** `web/` directory, current repository state.  
**Generated:** 2026-07-29.  
**Status legend:**

| Status | Meaning |
| --- | --- |
| **Fully Implemented** | Real (or mock-but-complete) UI, wired hook/API, and an existing route. Backend contract is known and mostly implemented on the hub, or the feature intentionally owns its data locally. |
| **Partially Implemented** | UI exists and is interactive, but relies on mocks, local state, or frontend-only derivation. Backend endpoints are missing or the feature is not yet connected. |
| **Placeholder** | Route/component exists, but only renders an empty-state or "coming soon" surface because the backend contract is not yet available. |
| **Not Implemented** | Referenced in navigation/docs but no code exists. |

---

## 1. Feature Inventory

### 1. Authentication

| | |
|---|---|
| **Feature name** | Sign-in / session |
| **Status** | Partially Implemented |
| **Routes** | `/login` (in `(auth)` group) |
| **Components** | `app/(auth)/login/page.tsx`, `app/(auth)/layout.tsx`, `components/auth/require-auth.tsx`, `components/providers/auth-provider.tsx` |
| **Backend endpoints used** | None wired yet. LocalStorage is used for token and principal. |
| **Expected user workflow** | User sees a sign-in card with email/password, clicks “Continue”, and is redirected to `/dashboard`. `RequireAuth` guards all routes inside `(app)`. |
| **Known limitations** | The form is a placeholder; credentials are not submitted anywhere. Real Supabase/device-token auth is pending (Phase 1.3). |
| **Dependencies** | `next/navigation`, `lib/auth/session.ts`, `lib/auth/principals.ts` |
| **How to manually test** | Open `/login`, enter any values, click Continue → land on `/dashboard`. Delete `orovi.session.*` from localStorage and refresh a protected route → redirect to `/login`. |
| **Automated tests** | `tests/auth/require-auth.test.tsx` |

### 2. Dashboard

| | |
|---|---|
| **Feature name** | Mission Control Dashboard |
| **Status** | Fully Implemented |
| **Routes** | `/dashboard` |
| **Components** | `app/(app)/dashboard/page.tsx`, `dashboard-client.tsx`, `components/tasks-widget.tsx`, `components/journal-widget.tsx`, `components/system-status-widget.tsx`, `components/metrics-row.tsx`, `components/dashboard-header.tsx` |
| **Backend endpoints used** | `GET /api/v1/tasks/`, `GET /api/v1/journal/today`, `GET /health`, `GET /api/v1/ai/health` |
| **Expected user workflow** | After sign-in the user lands on a personalized dashboard that answers “What is happening?”, “What should I do next?”, and “Am I making progress?”. |
| **Known limitations** | Login is faked, so the greeting name comes from whatever principal was stored in localStorage. |
| **Dependencies** | `use-dashboard.ts` (wraps TanStack Query), `lib/api/tasks.ts`, `lib/api/journal.ts`, `lib/api/health.ts` |
| **How to manually test** | Navigate `/dashboard`; verify greeting, metrics cards, tasks widget, journal widget, and system status widget render. |
| **Automated tests** | `tests/app/dashboard/dashboard-client.test.tsx`, `tests/app/dashboard/components/*.test.tsx` |

### 3. Tasks

| | |
|---|---|
| **Feature name** | Tasks workspace |
| **Status** | Fully Implemented |
| **Routes** | `/tasks`, `/tasks/new`, `/tasks/[id]` |
| **Components** | `app/(app)/tasks/page.tsx`, `tasks/new/page.tsx`, `tasks/[id]/page.tsx`, `components/task-filters.tsx`, `task-form.tsx`, `task-list.tsx`, `task-list-item.tsx`, `task-status-badge.tsx`, `task-priority-badge.tsx` |
| **Backend endpoints used** | `GET /api/v1/tasks/`, `GET /api/v1/tasks/{id}`, `POST /api/v1/tasks/`, `PATCH /api/v1/tasks/{id}`, `DELETE /api/v1/tasks/{id}` |
| **Expected user workflow** | List tasks → filter/sort → click to view/edit → create new task → mark complete/reopen/delete. |
| **Known limitations** | Filtering and sorting are client-side today. No backend pagination/cursor support yet (B-07). |
| **Dependencies** | `lib/api/tasks.ts`, `hooks/use-tasks.ts`, `lib/utils/tasks.ts` |
| **How to manually test** | Create a task on `/tasks/new`, edit it on `/tasks/[id]`, toggle status, delete it, and filter the list on `/tasks`. |
| **Automated tests** | `tests/app/tasks/components/*.test.tsx`, `tests/components/button.test.tsx`, etc. (no dedicated page-level test) |

### 4. Projects

| | |
|---|---|
| **Feature name** | Projects workspace |
| **Status** | Placeholder |
| **Routes** | `/projects` |
| **Components** | `app/(app)/projects/page.tsx` |
| **Backend endpoints used** | None (tracked as B-15). |
| **Expected user workflow** | N/A — route renders a designed empty state. |
| **Known limitations** | Backend API not designed. |
| **Dependencies** | `components/ui/empty-state.tsx` |
| **How to manually test** | Visit `/projects` → see “Projects are coming soon”. |
| **Automated tests** | None |

### 5. Goals

| | |
|---|---|
| **Feature name** | Goals workspace |
| **Status** | Placeholder |
| **Routes** | `/goals` |
| **Components** | `app/(app)/goals/page.tsx` |
| **Backend endpoints used** | None (tracked as B-16). |
| **Expected user workflow** | N/A — route renders a designed empty state. |
| **Known limitations** | Backend API not designed. |
| **Dependencies** | `components/ui/empty-state.tsx` |
| **How to manually test** | Visit `/goals` → see “Goals are coming soon”. |
| **Automated tests** | None |

### 6. Journal

| | |
|---|---|
| **Feature name** | Journal workspace |
| **Status** | Fully Implemented |
| **Routes** | `/journal` (redirects to `/journal/today`), `/journal/today`, `/journal/[id]`, `/journal/search`, `/journal/calendar`, `/journal/recent` |
| **Components** | `app/(app)/journal/page.tsx`, `today/page.tsx`, `[id]/page.tsx`, `search/page.tsx`, `calendar/page.tsx`, `recent/page.tsx`, `components/journal-writing-surface.tsx`, `journal-entry-nav.tsx`, `journal-calendar.tsx`, `journal-search.tsx`, `journal-history.tsx`, `journal-insights.tsx`, `journal-recent-list.tsx`, `journal-sidebar.tsx`, `journal-toolbar.tsx` |
| **Backend endpoints used** | `GET /api/v1/journal/today`, `GET /api/v1/journal/{id}`, `PUT /api/v1/journal/{id}`, `GET /api/v1/journal/search`, `GET /api/v1/journal/calendar`, `GET /api/v1/journal/recent` |
| **Expected user workflow** | Open today’s entry → write/autosave → navigate dates via calendar → search past entries → browse recent entries. |
| **Known limitations** | History browser and AI insights sheet are UI placeholders pending `GET /api/v1/journal/{id}/revisions` and `GET /api/v1/journal/{id}/insights` (B-23, B-25). |
| **Dependencies** | `lib/api/journal.ts`, `hooks/use-journal.ts` |
| **How to manually test** | Go to `/journal/today`, type content, observe autosave; visit `/journal/search?q=focus`, `/journal/calendar`, and `/journal/recent`. |
| **Automated tests** | `tests/app/journal/components/*.test.tsx`, `tests/app/journal/page.test.tsx` |

### 7. Reading

| | |
|---|---|
| **Feature name** | Reading Library |
| **Status** | Partially Implemented |
| **Routes** | `/reading`, `/reading/[id]`, `/reading/[id]/read` |
| **Components** | `app/(app)/reading/page.tsx`, `[id]/page.tsx`, `[id]/read/page.tsx`, `components/book-grid.tsx`, `book-list.tsx`, `book-card.tsx`, `book-filters.tsx`, `reading-status-section.tsx`, `reading-empty-state.tsx`, `reader-view.tsx`, `reader-panel.tsx` |
| **Backend endpoints used** | None — fully mocked in `lib/api/reading.ts` and `lib/api/reading-content.ts`. Real endpoints are pending. |
| **Expected user workflow** | Browse a seeded library → filter/sort → view book detail → continue reading in the reader. |
| **Known limitations** | All books, create/update/delete, and chapter content are in-memory mocks. `/reading/new` route does not exist despite the “Add book” button linking to it. |
| **Dependencies** | `lib/api/reading.ts`, `lib/api/reading-content.ts`, `hooks/use-reading.ts`, `lib/utils/reading.ts` |
| **How to manually test** | Visit `/reading`, toggle grid/list, open a book, click “Continue reading”. |
| **Automated tests** | None identified |

### 8. AI Chat

| | |
|---|---|
| **Feature name** | AI Chat |
| **Status** | Fully Implemented (with local-only rename/delete) |
| **Routes** | `/chat`, `/chat/[id]` |
| **Components** | `app/(app)/chat/page.tsx`, `[id]/page.tsx`, `layout.tsx`, `app/chat/components/chat-composer.tsx`, `chat-message.tsx`, `chat-conversation-view.tsx`, `chat-sidebar.tsx`, `chat-context-panel.tsx`, `chat-empty-state.tsx`, `streaming-indicator.tsx` |
| **Backend endpoints used** | `GET /api/v1/ai/conversations`, `GET /api/v1/ai/conversations/{id}`, `POST /api/v1/ai/chat` (NDJSON stream) |
| **Expected user workflow** | Start a new chat → message streams → persisted conversation → continue in `/chat/[id]`. |
| **Known limitations** | Rename and delete conversation mutations are local-cache mocks until B-28 lands. |
| **Dependencies** | `lib/api/ai-chat.ts`, `hooks/use-ai-chat.ts`, `lib/utils/ndjson.ts` |
| **How to manually test** | Open `/chat`, send a message, verify streaming text and final redirect to `/chat/{id}`. |
| **Automated tests** | `tests/app/chat/components/*.test.tsx` |

### 9. Statistics & Insights

| | |
|---|---|
| **Feature name** | Statistics workspace |
| **Status** | Partially Implemented |
| **Routes** | `/statistics`, `/statistics/[domain]` |
| **Components** | `app/(app)/statistics/page.tsx`, `components/statistics-client.tsx`, `statistics-time-range.tsx`, `chart-card.tsx`, `insight-card.tsx`, `trend-badge.tsx`, `activity-bar-chart.tsx`, `task-status-chart.tsx`, `reading-progress-chart.tsx`, `trend-line-chart.tsx`, `comparison-chart.tsx`, `productivity-insight.tsx`, `statistics-reports.tsx`, `activity-timeline.tsx`, `[domain]/components/statistics-detail-client.tsx` |
| **Backend endpoints used** | No dedicated analytics endpoint. Frontend derives metrics from `GET /api/v1/tasks/`, `GET /api/v1/journal/recent`, `GET /api/v1/ai/conversations`, and the mocked `listBooks()`. |
| **Expected user workflow** | Select a time range → view productivity score, task completion, journal streak, reading progress, AI conversations, trends, and insights → drill into a domain. |
| **Known limitations** | Analytics are computed client-side from list endpoints; trends use deterministic placeholder logic because historical time-series data is not available. See B-48, B-11, B-13, B-14. |
| **Dependencies** | `lib/api/statistics.ts`, `hooks/use-statistics.ts`, `lib/utils/statistics.ts`, `recharts` |
| **How to manually test** | Visit `/statistics`, switch time ranges, click a trend to open `/statistics/tasks`, etc. |
| **Automated tests** | None identified |

### 10. Universal Search / Command Palette

| | |
|---|---|
| **Feature name** | Global search & command palette |
| **Status** | Partially Implemented |
| **Routes** | Invoked globally via `Cmd/Ctrl+K` |
| **Components** | `components/ui/command-palette.tsx`, `components/ui/command.tsx`, `components/ui/preview-panel.tsx`, `components/ui/search-result.tsx`, `hooks/use-search.ts`, `hooks/use-search-collections.ts` |
| **Backend endpoints used** | None — uses an in-memory mock index in `lib/api/search.ts`. |
| **Expected user workflow** | Press `⌘K` / `Ctrl+K` → type query → navigate results with keyboard → open an item. Empty state shows quick actions, pinned, frequent, recent, history, and favorites placeholders. |
| **Known limitations** | Search is entirely client-side and mocked. Cross-device history/favorites/pinned do not exist. Backend endpoint requested in B-80. |
| **Dependencies** | `lib/api/search.ts`, `cmdk`, `lucide-react` |
| **How to manually test** | Press `Cmd/Ctrl+K`, type “task”, navigate with arrows, press Enter to open a result. |
| **Automated tests** | `tests/components/command.test.tsx`, `tests/components/search-input.test.tsx` (no command-palette page test) |

### 11. Settings & Personalization

| | |
|---|---|
| **Feature name** | Settings workspace |
| **Status** | Partially Implemented |
| **Routes** | `/settings` (redirects to `/settings/profile`), `/settings/profile`, `/settings/account`, `/settings/appearance`, `/settings/notifications`, `/settings/security`, `/settings/privacy`, `/settings/trust`, `/settings/dashboard`, `/settings/journal`, `/settings/reading`, `/settings/accessibility`, `/settings/connected-services`, `/settings/ai`, `/settings/advanced`, `/settings/about` |
| **Components** | `app/(app)/settings/layout.tsx`, `components/settings-sidebar.tsx`, `components/settings-card.tsx`, `components/settings-row.tsx`, `components/settings-section.tsx`, `components/toggle-preference.tsx`, `components/select-preference.tsx`, `components/placeholder-card.tsx`, `components/connected-service-card.tsx`, `components/save-status-indicator.tsx`, `components/security-session-row.tsx`, subpage `*-client.tsx` files |
| **Backend endpoints used** | None for most subpages. Appearance/accessibility/local preferences are stored in `localStorage`. Trust & Privacy uses `lib/api/privacy.ts` (mock). Connected services are local placeholders. |
| **Expected user workflow** | Open settings → choose a category → adjust preferences. Trust & Privacy is its own tabbed workspace. |
| **Known limitations** | Most backend-dependent settings (profile, account, locale, accent color, connected services, security sessions) are placeholders or mock-saved locally. See backend feedback items B-52, B-60–B-68. |
| **Dependencies** | `components/providers/settings-provider.tsx`, `hooks/use-local-storage.ts`, `lib/api/privacy.ts` |
| **How to manually test** | Visit each `/settings/*` route, toggle options, refresh the page, and verify local persistence. |
| **Automated tests** | None identified |

### 12. Notifications

| | |
|---|---|
| **Feature name** | In-app notification center |
| **Status** | Partially Implemented |
| **Routes** | Bell icon in topbar |
| **Components** | `components/ui/notification-center.tsx`, `components/providers/notification-provider.tsx` |
| **Backend endpoints used** | None — notifications are local React state. |
| **Expected user workflow** | Click the bell → view/dismiss/mark-read notifications. |
| **Known limitations** | No server-side push or inbox. Notifications only appear if a component calls `addNotification()`. |
| **Dependencies** | `components/providers/global-ui-provider.tsx` |
| **How to manually test** | Trigger an action that adds a notification (e.g. task update toast is separate), open the bell, and mark as read/dismiss. |
| **Automated tests** | `tests/components/notification-center.test.tsx` |

### 13. Trust, Privacy & AI Memory

| | |
|---|---|
| **Feature name** | Trust & Privacy Center / AI Memory controls |
| **Status** | Partially Implemented |
| **Routes** | `/settings/trust` |
| **Components** | `app/(app)/settings/trust/page.tsx`, `trust-center-client.tsx`, `components/overview-section.tsx`, `memory-center-section.tsx`, `memory-controls-section.tsx`, `data-dashboard-section.tsx`, `export-data-section.tsx`, `delete-data-section.tsx`, `transparency-section.tsx`, `privacy-modes-section.tsx`, `permissions-section.tsx` |
| **Backend endpoints used** | None — `lib/api/privacy.ts` is an in-memory mock. |
| **Expected user workflow** | Browse AI memories, toggle privacy controls, view data dashboard, request export, delete data, review what Orovi knows, choose privacy modes, and review device permissions. |
| **Known limitations** | All persistence is in-memory and resets on reload. Real endpoints are pending (B-103–B-112). Legal docs in `docs/legal/` are drafts requiring attorney review. |
| **Dependencies** | `lib/api/privacy.ts`, `zod` |
| **How to manually test** | Open `/settings/trust`, browse each tab, edit a memory, request an export, delete a memory. |
| **Automated tests** | None identified |

### 14. Progressive Web App (PWA)

| | |
|---|---|
| **Feature name** | PWA runtime |
| **Status** | Partially Implemented |
| **Routes** | Global (`/`) |
| **Components** | `components/providers/pwa-provider.tsx`, `components/ui/offline-banner.tsx`, `components/ui/install-prompt.tsx`, `hooks/use-install-prompt.ts`, `hooks/use-service-worker.ts`, `public/sw.js`, `public/offline.html` |
| **Backend endpoints used** | None |
| **Expected user workflow** | Browser offers install → user clicks install. Offline banner appears when `navigator.onLine` is false. |
| **Known limitations** | There is no `public/manifest.webmanifest` file despite `<link rel="manifest" href="/manifest.webmanifest">` in `app/layout.tsx`. No offline sync/outbox logic (backend blockers B-96–B-101). |
| **Dependencies** | Browser `beforeinstallprompt` event, service worker API |
| **How to manually test** | Go offline → see banner. Trigger install prompt on a supporting browser. |
| **Automated tests** | None identified |

### 15. Shared Components & Design System

| | |
|---|---|
| **Feature name** | Orovi UI primitives and layout system |
| **Status** | Fully Implemented |
| **Routes** | Used across all routes |
| **Components** | `components/ui/*`, `components/layout/*`, `components/providers/*` |
| **Backend endpoints used** | None |
| **Expected user workflow** | Consistent buttons, cards, forms, dialogs, navigation, and responsive layout throughout the app. |
| **Known limitations** | Some exported primitives (`accordion`, `breadcrumb`, `pagination`, `slider`, `radio-group`, `context-menu`, `drawer`, `combobox`) are not yet imported by any route. They are part of the design-system library and have unit tests. |
| **Dependencies** | Radix UI, Tailwind CSS, `class-variance-authority`, `tailwind-merge`, `lucide-react` |
| **How to manually test** | Open Storybook-less; inspect pages for consistent button/select/dialog behavior. |
| **Automated tests** | `tests/components/*.test.tsx`, `tests/layout/*.test.tsx`, `tests/providers/*.test.tsx` |

### 16. AI Memory (frontend surface)

| | |
|---|---|
| **Feature name** | AI Memory transparency |
| **Status** | Partially Implemented |
| **Routes** | `/settings/trust` (Memory tab) and context used by AI Chat |
| **Components** | `memory-center-section.tsx`, `memory-controls-section.tsx`, `transparency-section.tsx` |
| **Backend endpoints used** | Mock only (`lib/api/privacy.ts`). |
| **Expected user workflow** | View memories, edit/delete/disable them, understand what the AI knows. |
| **Known limitations** | No real memory backend; chat does not yet expose a “context used” panel (B-111). |
| **Dependencies** | `lib/api/privacy.ts` |
| **How to manually test** | Go to `/settings/trust` → Memory / What Orovi Knows tabs. |
| **Automated tests** | None identified |

### 17. Legal / Trust Documentation

| | |
|---|---|
| **Feature name** | Legal policy drafts |
| **Status** | Partially Implemented |
| **Location** | `docs/legal/` |
| **Components** | `docs/legal/privacy-policy.md`, `terms-of-service.md`, `cookie-policy.md`, `data-retention-policy.md`, `ai-transparency-policy.md`, `acceptable-use-policy.md`, `account-deletion-policy.md` |
| **Backend endpoints used** | None |
| **Expected user workflow** | Users can read linked policies (not yet surfaced in UI). |
| **Known limitations** | All are marked **DRAFT — REQUIRES LEGAL REVIEW**. They are not yet linked from the app. |
| **Dependencies** | Markdown renderer / static site (not wired) |
| **How to manually test** | Open each `docs/legal/*.md` file. |
| **Automated tests** | None |

---

## 2. Hidden Features

Features that exist in code but are not obvious from the primary navigation or are triggered by shortcuts.

1. **Global command palette** — `Cmd/Ctrl+K` opens the universal search palette (`components/ui/command-palette.tsx`).
2. **Chat keyboard shortcuts** — `Mod+Shift+O` opens a new chat; `Mod+Shift+F` focuses sidebar search (`app/(app)/chat/layout.tsx`).
3. **Skip-to-main-content link** — first focusable element on every page (`app/layout.tsx`).
4. **Reduced motion / high contrast / font scale / density** — controlled via `SettingsProvider` and persisted to `localStorage`.
5. **PWA install prompt** — appears automatically on browsers that fire `beforeinstallprompt`.
6. **Service worker** — `public/sw.js` is registered; currently minimal (no sync).
7. **React Query Devtools** — loaded automatically in development builds.
8. **Journal drill-down routes** — `/journal/search`, `/journal/calendar`, `/journal/recent` are reachable from the journal workspace.
9. **Statistics drill-down** — `/statistics/tasks`, `/statistics/journal`, `/statistics/reading`, `/statistics/ai`.
10. **Trust & Privacy Center** — reachable at `/settings/trust` but not heavily advertised.
11. **Notification center** — bell in topbar opens an inbox popover.
12. **LocalStorage-backed recent searches / pinned / history / commands** — managed by `use-search-collections.ts`.

---

## 3. Incomplete Features

| # | Feature | Why it is incomplete | Tracking |
|---|---------|----------------------|----------|
| 1 | Real authentication / sign-in | Form is a placeholder; no JWT exchange or `/auth/me` call. | Phase 1.3 / B-08, B-09 |
| 2 | Projects workspace | Only a placeholder page; no backend. | B-15 |
| 3 | Goals workspace | Only a placeholder page; no backend. | B-16 |
| 4 | Reading library real data | Entire module is mocked; no backend. | Phase 6.x / reading endpoints |
| 5 | Add book flow | `/reading/new` route missing; button in `/reading` links to a non-existent route. | — |
| 6 | Global search backend | Search index, ranking, and history are all mocked. | B-80–B-95 |
| 7 | Statistics analytics endpoints | Metrics derived client-side from list endpoints; no historical data. | B-48, B-11–B-14 |
| 8 | Settings backend persistence | Profile, account, locale, accent color, connected services, etc. are placeholders. | B-52, B-60–B-68 |
| 9 | Trust & Privacy backend | Memories, preferences, data dashboard, export, deletion, transparency, permissions are all mocked. | B-103–B-112 |
| 10 | AI Chat rename/delete | Mutations only update local TanStack Query cache. | B-28 |
| 11 | Notification push / server inbox | Notifications are local-only. | — |
| 12 | Offline sync / outbox | Only an offline banner exists; no write queue. | B-96–B-101 |
| 13 | Manifest / install metadata | `app/layout.tsx` references `/manifest.webmanifest` but the file is missing from `public/`. | — |
| 14 | Calendar main route | `/calendar` is in navigation but no route exists. | — |
| 15 | Help route | `/help` is in navigation but no route exists. | — |
| 16 | `/projects/new` route | Referenced by command-palette quick actions and search hits but not implemented. | — |

---

## 4. Dead Code

Components/pages that exist but are not used by any implemented route or are referenced only by non-existent routes.

1. **Unused design-system primitives** (no route imports them): `accordion`, `breadcrumb`, `pagination`, `slider`, `radio-group`, `context-menu`, `drawer`, `combobox` in `components/ui/`. They are exported from `components/ui/index.ts` and have tests, so they are “dead” from an app-feature perspective but not from a library perspective.
2. **Calendar route** — navigation links to `/calendar`; no `app/(app)/calendar/` directory.
3. **Help route** — navigation links to `/help`; no `app/(app)/help/` directory.
4. **Reading “Add book” route** — `/reading/new` is referenced in `/reading` but does not exist.
5. **Projects “Create project” route** — `/projects/new` is referenced in command-palette quick actions but does not exist.
6. **Manifest file** — `public/manifest.webmanifest` is referenced in layout but missing.
7. **Trust & Privacy legal doc links** — policies exist in `docs/legal/` but are not yet linked from the UI.

---

## 5. Missing Integrations

Frontend features that cannot work without backend functionality. Derived from `docs/frontend/05-backend-feedback.md` and code comments.

| Backend need | Frontend feature blocked | Feedback ID |
| --- | --- | --- |
| AI memory list/search/update/delete/archive endpoints | Trust Center → AI Memory | B-103, B-104 |
| Privacy preferences endpoint | Trust Center → Controls / Privacy Modes | B-105 |
| Data dashboard endpoint | Trust Center → Data Dashboard | B-106 |
| Data export endpoints | Trust Center → Export | B-107 |
| Bulk deletion / account deletion endpoints | Trust Center → Delete | B-108 |
| AI transparency snapshot endpoint | Trust Center → What Orovi Knows | B-109 |
| Permission status endpoint | Trust Center → Permissions | B-110 |
| Global search endpoint | Command palette search | B-80 |
| Server-side recent searches, favorites, pinned, frequent, history | Command palette collections | B-82, B-85–B-89 |
| Statistics overview/trends/insights/timeline/detail endpoints | Statistics & Insights | B-48, B-11–B-14 |
| Projects / Goals endpoints | Projects / Goals workspaces | B-15, B-16 |
| Reading endpoints | Reading library | Phase 6.x |
| Connected services OAuth endpoints | Settings → Connected Services | B-64 |
| Device/session management endpoints | Settings → Security | B-65 |
| Recent login audit endpoint | Settings → Security history | B-66 |
| Dashboard/journal/reading/locale/accent/advanced preferences endpoints | Settings subpages | B-60, B-61, B-62, B-63, B-67, B-68 |
| `/auth/me`, `/auth/device-register`, `/auth/device-refresh` | Real authentication | B-08, B-09 |
| Rename/delete conversation endpoints | AI Chat conversation management | B-28 |
| Offline outbox / delta sync / attachment endpoints | PWA offline write support | B-96–B-101 |

---

## 6. Recommended Manual Testing Order

A numbered checklist that starts with login and ends with advanced features.

1. **Authentication**
   - [ ] Open `/login`.
   - [ ] Enter any email/password and click Continue.
   - [ ] Confirm redirect to `/dashboard`.
   - [ ] Clear `orovi.session.*` from localStorage and refresh a protected route → should redirect to `/login`.

2. **Dashboard**
   - [ ] Verify greeting, date, metrics row, tasks widget, journal widget, system status widget.
   - [ ] Click a task in the widget → navigate to `/tasks/[id]`.
   - [ ] Click journal widget action → navigate to `/journal/today`.

3. **Tasks**
   - [ ] Go to `/tasks`.
   - [ ] Create a task via `/tasks/new`.
   - [ ] Edit the task on `/tasks/[id]`.
   - [ ] Toggle complete/reopen.
   - [ ] Delete the task.
   - [ ] Use filters and sorting.

4. **Journal**
   - [ ] Go to `/journal/today`.
   - [ ] Write content and wait for autosave.
   - [ ] Visit `/journal/calendar`, click a date.
   - [ ] Search at `/journal/search?q=focus`.
   - [ ] Browse `/journal/recent`.

5. **Reading**
   - [ ] Go to `/reading`.
   - [ ] Toggle grid/list and filters.
   - [ ] Open a book → `/reading/[id]`.
   - [ ] Click “Continue reading” → `/reading/[id]/read`.

6. **AI Chat**
   - [ ] Open `/chat`.
   - [ ] Send a message and observe streaming.
   - [ ] Confirm redirect to `/chat/[id]`.
   - [ ] Use chat sidebar and keyboard shortcuts.

7. **Statistics**
   - [ ] Visit `/statistics`.
   - [ ] Switch time ranges.
   - [ ] Click a trend → `/statistics/[domain]`.

8. **Universal Search**
   - [ ] Press `Cmd/Ctrl+K`.
   - [ ] Type a query and navigate results with keyboard.
   - [ ] Open a result.

9. **Settings & Personalization**
   - [ ] Visit `/settings/profile`.
   - [ ] Change theme/density/font scale in `/settings/appearance` and refresh.
   - [ ] Visit `/settings/trust` and explore each tab.

10. **Notifications**
    - [ ] Trigger a UI action that adds a notification (or manually call `addNotification`).
    - [ ] Open the bell, mark read, dismiss.

11. **PWA / Offline**
    - [ ] Go offline → see offline banner.
    - [ ] On a supporting browser, verify install prompt appears.
    - [ ] Check that `public/manifest.webmanifest` is still missing (known issue).

12. **Accessibility / Responsive**
    - [ ] Tab through pages with keyboard only.
    - [ ] Resize to tablet/phone widths.
    - [ ] Verify skip-to-content link and reduced-motion settings.

---

## 7. Automated Test Coverage Snapshot

| Area | Files | Notes |
| --- | --- | --- |
| Components | `tests/components/*.test.tsx` | Covers button, card, command, combobox, drawer, alert, toaster, skeleton, stat-card, metric-card, etc. |
| Layout | `tests/layout/*.test.tsx` | Nav item active states. |
| Hooks | `tests/hooks/*.test.ts` | use-media-query, use-hotkeys, use-online, use-local-storage, use-mounted, use-prefers-reduced-motion. |
| Auth | `tests/auth/require-auth.test.tsx` | RequireAuth guard behavior. |
| Utils | `tests/lib/utils/cn.test.ts`, `tasks.test.ts`, `markdown.test.ts` | Small utility coverage. |
| Validation | `tests/lib/validation/envelope.test.ts` | Envelope schema parsing. |
| App components | `tests/app/chat/components/*.test.tsx`, `tests/app/dashboard/components/*.test.tsx`, `tests/app/journal/components/*.test.tsx`, `tests/app/journal/page.test.tsx`, `tests/app/tasks/components/*.test.tsx` | Component-level coverage for major workspaces. |
| **Gaps** | | No page-level tests for reading, statistics, settings, trust/privacy; no integration tests for journal autosave, chat streaming, or search. |

---

## 8. Quick Reference: Route Status

| Route | Status |
| --- | --- |
| `/` | Fully Implemented (landing) |
| `/login` | Partially Implemented (placeholder auth) |
| `/dashboard` | Fully Implemented |
| `/tasks`, `/tasks/new`, `/tasks/[id]` | Fully Implemented |
| `/projects` | Placeholder |
| `/goals` | Placeholder |
| `/journal`, `/journal/today`, `/journal/[id]`, `/journal/search`, `/journal/calendar`, `/journal/recent` | Fully Implemented |
| `/reading`, `/reading/[id]`, `/reading/[id]/read` | Partially Implemented (mock) |
| `/reading/new` | Not Implemented |
| `/chat`, `/chat/[id]` | Fully Implemented (local rename/delete) |
| `/statistics`, `/statistics/[domain]` | Partially Implemented (client-derived) |
| `/settings/*` | Partially Implemented |
| `/calendar` | Not Implemented |
| `/help` | Not Implemented |
| `/projects/new` | Not Implemented |

---

*This inventory is based solely on the files present in the current repository. It intentionally does not infer features from planning documents that are not reflected in code.*
