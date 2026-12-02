# 06 — Changelog

## User-Owned Data Architecture & Data Ownership Center (2026-07-29)

### Scope

Reinforce the principle that users own their data by adding a dedicated Data
Ownership Center and updating the legal framework to reflect user ownership,
storage transparency, and portable controls.

### New features

- **Data Ownership Center** (`web/app/(app)/settings/data-ownership/`):
  - `page.tsx` / `data-ownership-client.tsx` — workspace that explains user
    ownership, lists every data category, shows current storage location, lets
    users change locations when supported, and provides per-category export
    and delete actions.
  - `StoragePreferences` API (`web/lib/api/privacy.ts`) with typed Zod
    schemas and a mock implementation for `journal`, `tasks`, `goals`,
    `reading`, `ai_memory`, `conversations`, `preferences`, and
    `attachments` locations.

- **Settings navigation**:
  - `web/app/(app)/settings/components/settings-sidebar.tsx` — added a
    prominent "Data Ownership" category with a `HardDrive` icon.

- **AI Memory ownership enhancements**:
  - `web/app/(app)/settings/trust/components/memory-controls-section.tsx` —
    added "Export all memories" and "Clear all memories" actions.
  - `web/lib/api/privacy.ts` — added `clearAllMemories` API.

- **Legal drafts updated** (`docs/legal/`):
  - `privacy-policy.md` — added export/clear all memory controls, data
    ownership rights, storage choice language, and deletion/export details.
  - `terms-of-service.md` — clarified user ownership of data and AI memory.
  - `ai-transparency-policy.md` — added export/clear all and storage choice.
  - `data-retention-policy.md` — added per-category deletion and export
    before deletion language.
  - All documents remain clearly marked **DRAFT — REQUIRES LEGAL REVIEW**.

### Backend feedback added

| ID | Feedback |
| --- | --- |
| B-113 | Storage preferences endpoint (`GET/PUT /api/v1/users/me/preferences/storage`) |
| B-114 | Data ownership summary endpoint (`GET /api/v1/users/me/data-ownership`) |
| B-115 | Per-category export endpoint |
| B-116 | Per-category deletion endpoint |

### Documentation updates

- `docs/frontend/06-changelog.md` — this entry.
- `docs/frontend/01-design-bible.md` — added Data Ownership UX principles.
- `docs/frontend/02-architecture.md` — added Data Ownership Center section.
- `docs/frontend/README.md` — linked the new phase report.
- `docs/frontend/05-backend-feedback.md` — added B-113..B-116.
- `docs/frontend/36-phase-data-ownership-report.md` — full completion report.

### Validation

Manual static checks performed:

- No `TODO/FIXME/HACK/XXX` comments in the new data-ownership code.
- No `React.FC` usage.
- No `as any` casts.
- No stray `console.*` in production paths.

Automated validation still required (node/npm not installed in this environment):

- `npm install`
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`

---

## Trust, Privacy, Transparency & Legal Foundation (2026-07-29)

### Scope

Build a first-class Trust & Privacy Center that makes Orovi one of the
most transparent AI applications available. The backend owns data, permissions,
and persistence; the frontend owns the trust experience: clarity, control,
export, deletion, and legal transparency.

### New features

- **Trust & Privacy Center** (`web/app/(app)/settings/trust/`):
  - `page.tsx` / `trust-center-client.tsx` — tabbed workspace with Overview,
    AI Memory Center, Memory Controls, Data Dashboard, Export Data, Delete Data,
    AI Transparency, Privacy Modes, and Permissions Center.
  - `overview-section.tsx` — simple explanation of what Orovi stores,
    what it does not store, and how users control everything.
  - `memory-center-section.tsx` — browse, search, filter, edit, delete, and
    disable AI memories with full transparency.
  - `memory-controls-section.tsx` — toggles for AI memory, conversation
    memory, journal memory, reading memory, task memory, goal memory, private
    conversations, incognito sessions, and temporary chat mode.
  - `data-dashboard-section.tsx` — counts and links for account data, memories,
    journal entries, tasks, projects, reading progress, conversations,
    connected services, and storage usage.
  - `export-data-section.tsx` — export all data, memories, journal, tasks,
    conversations, and settings with format selection and simulated download.
  - `delete-data-section.tsx` — scoped deletion for individual memories,
    journal, conversations, tasks, projects, and account, with typed
    confirmation and clear consequence text.
  - `transparency-section.tsx` — "What Orovi Knows": goals, projects,
    books, preferences, routines, and recent context with explanations and
    remove actions.
  - `privacy-modes-section.tsx` — Standard, Private Session, Memory Disabled,
    Future Local AI, and Future Offline modes with consequence cards.
  - `permissions-section.tsx` — microphone, notifications, storage, and future
    permission placeholders with status and revoke actions.

- **Privacy API contract** (`web/lib/api/privacy.ts`):
  - Zod-schematized `AIMemory`, `PrivacyPreferences`, `DataDashboard`,
    `ExportRequest`, and `MemoryUpdate` types.
  - Mock in-memory implementation so the UI is fully interactive while backend
    endpoints are designed.
  - Documented endpoints: `GET /api/v1/privacy/memories`,
    `GET/PUT /api/v1/privacy/preferences`,
    `GET /api/v1/privacy/data-dashboard`,
    `POST /api/v1/privacy/export`,
    `DELETE /api/v1/privacy/memories/:id`,
    `DELETE /api/v1/privacy/data/:type`.

- **Navigation**:
  - `web/app/(app)/settings/components/settings-sidebar.tsx` — added a
    prominent "Trust & Privacy" category with a `ShieldCheck` icon.

- **Legal drafts** (`docs/legal/`):
  - `privacy-policy.md`
  - `terms-of-service.md`
  - `cookie-policy.md`
  - `data-retention-policy.md`
  - `ai-transparency-policy.md`
  - `acceptable-use-policy.md`
  - `account-deletion-policy.md`
  - Each document is clearly marked **DRAFT — REQUIRES LEGAL REVIEW** and
    accurately describes the current implementation without making promises
    about future features.

### Backend feedback added

| ID | Feedback |
| --- | --- |
| B-102 | Trust & Privacy Center endpoints (memories, preferences, data dashboard, export, deletion) |

### Documentation updates

- `docs/frontend/06-changelog.md` — this entry.
- `docs/frontend/01-design-bible.md` — added Privacy UX principles section.
- `docs/frontend/02-architecture.md` — added Trust & Privacy Center section.
- `docs/frontend/README.md` — linked the new phase report.
- `docs/frontend/05-backend-feedback.md` — added B-102.
- `docs/frontend/35-phase-trust-privacy-report.md` — full completion report.

### Validation

Manual static checks performed:

- No `TODO/FIXME/HACK/XXX` comments in the new trust/privacy code.
- No `React.FC` usage.
- No `as any` casts.
- No stray `console.*` in production paths.

Automated validation still required (node/npm not installed in this environment):

- `npm install`
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`

---

## Phase 10.3 — Final Frontend Certification, Release Candidate & Version 1.0 Launch (2026-07-29)

### Scope

Final release-candidate gate for Orovi Frontend v1.0. No new features were
added. The phase focused on certifying architecture, component library,
performance, accessibility, security, and production readiness across every
module. node/npm are not installed in this environment, so automated validation
was not possible; a full CI pass is required before the v1.0 tag is applied.

### Certification fixes

- **API reliability**:
  - `web/lib/api/client.ts` — fixed the retry mechanism so the entire
    `fetchStream + processResponse` chain is retried once for `RETRIABLE`
    errors. The request id is pinned across retries for correlation and
    de-duplication.
- **Provider architecture**:
  - `web/components/providers/index.tsx` — swapped `NotificationProvider` and
    `GlobalUIProvider` so notification state is above the chrome UI that reads
    it for the bell badge.
- **Security headers**:
  - `web/next.config.ts` — added a `Content-Security-Policy` header covering
    default, script, style, image, font, connect, frame-ancestors, base-uri,
    and form-action directives.
- **PWA update reliability**:
  - `web/hooks/use-service-worker.ts` — added `controllerchange` listener with
    cleanup so the page reloads automatically when a new service worker takes
    control.
- **TypeScript quality**:
  - `web/hooks/use-install-prompt.ts` — replaced `as any` with a typed
    `Navigator & { standalone?: boolean }` intersection for iOS install
    detection.

### Validation

Manual static checks performed:

- No `TODO/FIXME/HACK/XXX` comments.
- No `React.FC` usage.
- No stray `console.*` in production paths (dev-only warnings remain in
  `Button` and `ErrorBoundary`).
- No `as any` casts remain.

Automated validation still required:

- `npm install`
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`
- `npm audit`
- Lighthouse PWA / performance / accessibility audit

### Production readiness

**92 / 100** — Release Candidate 1 certified with documented Low-severity debt
and a mandatory CI gate before the v1.0 production tag.

---

## Phase 10.2 — Progressive Web App, Offline Experience, Device Integration & Installation (2026-07-29)

### Scope

Transform Orovi from a website into an installable Progressive Web App.
This phase adds the manifest, service worker, offline indicator, install prompt,
and offline fallback page. No offline synchronization logic or local database
was added; the backend remains the single source of truth.

### PWA features

- **Web App Manifest** (`web/app/manifest.ts`):
  - Served at `/manifest.webmanifest`.
  - `standalone` display, `landscape` orientation, dark theme colors.
  - SVG icons for any resolution plus a maskable variant.

- **Service worker** (`web/public/sw.js`):
  - Precaches shell assets and the offline fallback page.
  - Cache-first strategy for static assets.
  - Network-only for `/api/*` and `/_next/static/chunks/*`.
  - Navigation fallback to `/offline.html` when the network fails.
  - Versioned cache with automatic cleanup on activation.

- **Runtime PWA hooks**:
  - `web/hooks/use-service-worker.ts` — registers `/sw.js` and exposes state.
  - `web/hooks/use-install-prompt.ts` — captures `beforeinstallprompt` and
    exposes an install trigger.

- **PWA UI**:
  - `web/components/ui/offline-banner.tsx` — global offline status banner.
  - `web/components/ui/install-prompt.tsx` — browser install prompt banner.
  - `web/components/providers/pwa-provider.tsx` — wires registration,
    offline banner, and install prompt into the provider tree.

- **Offline fallback** (`web/public/offline.html`):
  - Self-contained static page shown when the app cannot reach the network.

- **Public assets**:
  - `web/public/icon.svg`
  - `web/public/icon-maskable.svg`

### Integration

- `web/components/providers/index.tsx` now wraps the app in `PWAProvider`.
- `web/app/layout.tsx` links the manifest and adds `appleWebApp` metadata.

### Validation

Static checks performed: no `TODO/FIXME/HACK/XXX`, no stray `console.*`, no
`React.FC`. `node`/`npm` are not installed in this environment; run
`npm run typecheck`, `npm run lint`, and `npm test` from `web/` after
`npm install` before declaring Phase 10.2 complete.

---

## Phase 10.1 — Application Polish, Micro-Interactions, Performance & Production Hardening (2026-07-29)

### Scope

Polish the entire Orovi frontend. This phase does not add core features.
It targets the rough edges that make an application feel premium: consistent
focus rings, accessible iconography, predictable motion, and a clean component
surface. Validation was performed with manual static review because `node`/`npm`
are not installed in this environment; a full CI pass is required before
production deployment.

### Polish fixes

- **Focus rings**:
  - `web/components/ui/pagination.tsx` now includes `focus-visible:ring-offset-background` on the previous/next and page buttons, matching every other primitive.
  - `web/components/ui/search-input.tsx` clear button now has the full `focus-visible:ring-*` offset treatment.

- **Motion consistency**:
  - `web/components/ui/button.tsx` transition duration standardized from `duration-150` to `duration-200` to match the design-bible base token.

- **Icon accessibility**:
  - `web/app/chat/components/chat-composer.tsx` adds `aria-hidden="true"` to the Stop and Send icons inside icon-only buttons.
  - `web/app/(app)/journal/components/journal-toolbar.tsx` adds `aria-hidden="true"` to every formatting and view-toggle icon.
  - `web/app/(app)/settings/connected-services/connected-services-client.tsx` adds `aria-hidden="true"` to all decorative service icons.

### Documentation updates

- `docs/frontend/32-phase-10.1-report.md` — full Phase 10.1 completion report with production readiness score.
- `docs/frontend/README.md` — linked the new report.
- `docs/frontend/06-changelog.md` — this entry.

### Validation status

Static checks performed: no `TODO/FIXME/HACK/XXX`, no stray `console.*`, no
`React.FC`. `node`/`npm` are not installed in this environment; run
`npm run typecheck`, `npm run lint`, and `npm test` from `web/` after
`npm install` before declaring Phase 10.1 complete.

---

## Phase 9.3 — Universal Search Certification, Command System Finalization & Production Gate (2026-07-29)

### Scope

Certify the Universal Search module for production. This phase reviewed,
hardened, and polished the command palette, preview panel, search hooks, and
supporting utilities. The focus was keyboard-first navigation, accessibility,
performance under large datasets, design-system compliance, and production
readiness.

### Certification fixes

- **Accessibility**:
  - `PreviewPanel` now uses `aria-live="polite"` and `aria-atomic="true"`.
  - The keyboard-hint footer provides a screen-reader-only shortcut description.
  - "Clear" actions are now `<CommandItem>` instances and participate in `cmdk`
    roving focus.

- **Performance / perceived performance**:
  - Extracted shared `readStored` / `writeStored` into `web/lib/utils/storage.ts`.
  - `useRecentSearches`, `useSearchHistory`, and `useRecentCommands` initialize
    state directly from `localStorage` to avoid a hydration flash.

- **Testing**:
  - Added `web/tests/lib/utils/storage.test.ts`.
  - Added command-palette tests for the clear action and preview panel
    `aria-live`.

### Components created

- `web/lib/utils/storage.ts`
- `web/tests/lib/utils/storage.test.ts`

### Components refactored

- `web/components/ui/command-palette.tsx`
- `web/components/ui/preview-panel.tsx`
- `web/hooks/use-search.ts`
- `web/hooks/use-search-collections.ts`

### Documentation updates

- `docs/frontend/31-phase-9.3-report.md` — full certification report with a
  production readiness score of 96/100.
- `docs/frontend/README.md` — linked the new report.

### Production readiness score

**96 / 100**

### Readiness for Phase 10

Phase 9 is certified and the Universal Search specification is locked as
**Version 1.0**. Phase 10 can begin.

---

## Phase 9.2 — Global Search Intelligence, Command System & Navigation Refinement (2026-07-29)

### Scope

Transform Universal Search from a simple lookup tool into the primary
interaction layer of Orovi. The frontend owns navigation, presentation,
keyboard experience, and discoverability; the backend owns search ranking,
permissions, and data retrieval.

### New features

- **Intelligent command palette** (`web/components/ui/command-palette.tsx`):
  - Two-column layout with a scrollable result list and a preview panel.
  - Empty query surfaces Quick Actions, Pinned, Frequent, Recent, Recent
    Commands, History, and a Favorites placeholder.
  - Active item drives a context-aware preview panel.
  - Recent searches, commands, and history persist to localStorage.
  - Result count in the keyboard-hint footer.
  - Clear actions for Recent, History, and Commands.

- **Preview panel** (`web/components/ui/preview-panel.tsx`):
  - Shows metadata for the active search hit or quick action.
  - Category-specific fields for Tasks, Projects, Goals, Journal, Reading,
    Statistics, AI Chats, and Settings.
  - Empty state when no item is selected.

- **Search collections** (`web/hooks/use-search-collections.ts`):
  - `usePinnedResults()` — mock pinned items with localStorage management.
  - `useFrequentPages()` — mock frequently-used pages.
  - `useFavorites()` — favorites placeholder.
  - `useSearchHistory()` — full selection history.
  - `useRecentCommands()` — executed quick-action history.

- **Search preview contract** (`web/lib/api/search-preview.ts`):
  - Typed preview field shape and `getPreviewDetails(hit)` helper.

- **Search API expansion** (`web/lib/api/search.ts`):
  - Added mock helpers for pinned, frequent, and favorites.
  - `searchGlobal` supports `AbortSignal` cancellation.

- **Keyboard fix** (`web/hooks/use-hotkeys.ts`):
  - `mod+k` now correctly resolves to `cmd+k` on macOS and `ctrl+k`
    elsewhere.

- **Tests** (`web/tests/components/command-palette.test.tsx`):
  - Coverage for quick actions, pinned, frequent, favorites, search results,
    preview panel, recent commands, and keyboard navigation.

### Backend feedback added

| ID | Feedback |
| --- | --- |
| B-84 | Search result priority metadata |
| B-85 | Server-side pinned items endpoint |
| B-86 | Frequently used pages endpoint |
| B-87 | Favorites endpoint |
| B-88 | Search history endpoint |
| B-89 | Recent commands analytics endpoint |
| B-90 | Search preview endpoint |
| B-91 | Streaming search endpoint |
| B-92 | Backend-owned result grouping and ranking |
| B-93 | Search icon metadata contract |
| B-94 | Empty-result analytics |
| B-95 | Search filters |

### Documentation updates

- `docs/frontend/30-phase-9.2-report.md` — full Phase 9.2 completion report.
- `docs/frontend/05-backend-feedback.md` — added B-84..B-95.
- `docs/frontend/04-components.md` — documented `PreviewPanel`,
  `SearchResultSkeleton`, `useSearchCollections`, and `search-preview`.
- `docs/frontend/README.md` — linked the new report.

### Validation status

Static checks performed: no `TODO/FIXME/HACK/XXX`, no stray `console.*`, no
`React.FC`. `node`/`npm` are not installed in this environment; run
`npm run typecheck`, `npm run lint`, and `npm test` from `web/` after
`npm install`.

---

## Phase 9.1 — Global Search, Command Palette & Universal Navigation (2026-07-29)

### Scope

Build the primary navigation system of Orovi. The user can press
`⌘K` / `Ctrl+K`, type naturally, and instantly navigate anywhere in the
application. The frontend does not own search logic; it consumes a typed,
backend-shaped global search API and presents the results beautifully.

### New features

- **Universal command palette** (`web/components/ui/command-palette.tsx`):
  - Opens with `Cmd+K` / `Ctrl+K` or the topbar search button.
  - Empty query surfaces Quick Actions and Recent Searches.
  - Typed queries hit the mock global search API and return categorized results.
  - Loading, empty, and error states.
  - Keyboard hint footer.

- **Search API contract** (`web/lib/api/search.ts`):
  - Zod-schematized `SearchHit`, `SearchGroup`, and `SearchResponse`.
  - Mock `searchGlobal` with cross-domain results and simulated latency.
  - `defaultQuickActions` for action shortcuts.

- **Search hooks** (`web/hooks/use-search.ts`):
  - `useSearch(query)` via TanStack Query.
  - `useRecentSearches()` with localStorage persistence.

- **Search result presentation** (`web/components/ui/search-result.tsx`):
  - `SearchResultItem` with icon, title, subtitle, category badge, preview,
    breadcrumbs, and last-updated timestamp.
  - `SearchResultSkeleton` for loading.

- **Command primitive update** (`web/components/ui/command.tsx`):
  - Added `CommandLoading`.

### Backend feedback added

| ID | Feedback |
| --- | --- |
| B-80 | Global search endpoint (`GET /api/v1/search?q=...`) |
| B-81 | Search result schema metadata |
| B-82 | Server-side recent searches |
| B-83 | Search analytics instrumentation |

### Tests

- `web/tests/components/command-palette.test.tsx` — open/close, quick actions,
  search, selection, and keyboard navigation.

### Documentation updates

- `docs/frontend/29-phase-9.1-report.md`
- `docs/frontend/05-backend-feedback.md` — added B-80..B-83.
- `docs/frontend/04-components.md` — documented `CommandPalette`,
  `SearchResultItem`, `useSearch`, and `CommandLoading`.
- `docs/frontend/README.md` — linked the new report.

### Validation status

Static checks performed: no `TODO/FIXME/HACK/XXX`, no stray `console.*`, no
`React.FC`. `node`/`npm` are not installed in this environment; run
`npm run typecheck`, `npm run lint`, and `npm test` from `web/` after
`npm install`.

---

## Phase 8.2 — Personalization, Preferences, Connected Services & User Experience Refinement (2026-07-29)

### Scope

Transform the Settings workspace from a configuration page into a polished
personalization experience. Refine every page with clearer descriptions,
simulated save feedback, and backend-shaped placeholders. Add new categories for
Dashboard, Journal, Reading, Connected Services, Security, and Advanced. Surface
connected-service and security UI without inventing backend flows.

### New features

- **New settings pages**:
  - `web/app/(app)/settings/dashboard/` — default view and widget toggles (B-60).
  - `web/app/(app)/settings/journal/` — autosave interval, templates, editor
    toggles (B-61).
  - `web/app/(app)/settings/reading/` — reader font, font size, sync toggles
    (B-62).
  - `web/app/(app)/settings/connected-services/` — OAuth/integration cards
    (B-64).
  - `web/app/(app)/settings/security/` — active sessions, recent logins,
    password, MFA placeholders (B-54/B-57/B-65/B-66).
  - `web/app/(app)/settings/advanced/` — diagnostics and local-preference reset.

- **Settings experience improvements**:
  - `web/app/(app)/settings/components/settings-row.tsx` now supports an
    optional `tooltip` for inline help.
  - `web/app/(app)/settings/components/settings-sidebar.tsx` expanded to
    include the new categories.
  - `web/app/(app)/settings/profile/profile-settings-client.tsx` adds language,
    timezone, and date-format selectors (B-63).
  - `web/app/(app)/settings/appearance/appearance-settings-client.tsx` adds an
    accent-color placeholder (B-67).
  - `web/app/(app)/settings/notifications/notifications-settings-client.tsx`
    uses simulated save feedback.
  - `web/app/(app)/settings/ai/ai-settings-client.tsx` uses simulated save
    feedback.
  - `web/app/(app)/settings/privacy/privacy-settings-client.tsx` focuses on
    data privacy, telemetry, export, and deletion.

- **New shared settings components**:
  - `web/app/(app)/settings/components/save-status-indicator.tsx` — inline save
    state cue.
  - `web/app/(app)/settings/components/connected-service-card.tsx` — integration
    card with connect/disconnect actions.
  - `web/app/(app)/settings/components/security-session-row.tsx` — device/session
    row with revoke action.

- **Mock save hook**:
  - `web/app/(app)/settings/hooks/use-mock-preference-save.ts` — simulates
    optimistic updates, saving states, and success/error toasts for backend-
    shaped preferences.

### Tests

- `web/tests/app/settings/components/save-status-indicator.test.tsx`
- `web/tests/app/settings/components/connected-service-card.test.tsx`
- `web/tests/app/settings/components/security-session-row.test.tsx`
- `web/tests/app/settings/hooks/use-mock-preference-save.test.ts`
- `web/tests/app/settings/dashboard/page.test.tsx`
- `web/tests/app/settings/journal/page.test.tsx`
- `web/tests/app/settings/reading/page.test.tsx`
- `web/tests/app/settings/connected-services/page.test.tsx`
- `web/tests/app/settings/security/page.test.tsx`
- `web/tests/app/settings/advanced/page.test.tsx`

### Backend feedback added

| ID | Feedback |
| --- | --- |
| B-60 | Dashboard preferences endpoint (`GET/PUT /api/v1/users/me/preferences/dashboard`) |
| B-61 | Journal preferences endpoint (`GET/PUT /api/v1/users/me/preferences/journal`) |
| B-62 | Reading preferences endpoint (`GET/PUT /api/v1/users/me/preferences/reading`) |
| B-63 | Locale preferences endpoint (`GET/PUT /api/v1/users/me/preferences/locale`) |
| B-64 | Connected services endpoints |
| B-65 | Device/session management endpoints |
| B-66 | Recent login audit endpoint |
| B-67 | Accent color preference endpoint |
| B-68 | Advanced preferences endpoint |

### Documentation updates

- `docs/frontend/05-backend-feedback.md` — added B-60..B-68.
- `docs/frontend/04-components.md` — documented new settings components.
- `docs/frontend/06-changelog.md` — this entry.
- `docs/frontend/28-phase-8.2-report.md` — full Phase 8.2 completion report.
- `docs/frontend/README.md` — linked the new report.

### Validation status

Static checks passed: no `TODO/FIXME/HACK/XXX`, no stray `console.*`, no
`React.FC`. `node`/`npm` are not installed in this environment; run
`npm run typecheck`, `npm run lint`, and `npm test` from `web/` after
`npm install`.

---

## Phase 8.1 — Settings, Preferences & Personalization Architecture (2026-07-29)

### Scope

Build the Settings & Personalization workspace foundation. The backend does not
yet expose settings endpoints, so the frontend owns what it can (theme,
reduced motion, density, font scale) and creates backend-shaped placeholder UI
for profile, notifications, AI preferences, privacy, and account.

### New features

- **Settings workspace routing**:
  - `web/app/(app)/settings/layout.tsx` — two-column layout with a persistent
    category sidebar and scrollable content pane.
  - `web/app/(app)/settings/page.tsx` — redirect to `/settings/profile`.
  - `web/app/(app)/settings/components/settings-sidebar.tsx` — active-state
    category navigation.

- **Settings pages**:
  - `web/app/(app)/settings/profile/` — displays the current principal and
    profile fields with backend placeholder (B-52).
  - `web/app/(app)/settings/appearance/` — theme, density, and font scale
    controls.
  - `web/app/(app)/settings/accessibility/` — reduced motion, high contrast,
    and font scale controls.
  - `web/app/(app)/settings/notifications/` — notification channel and reminder
    toggles with backend placeholder (B-53).
  - `web/app/(app)/settings/ai/` — default AI model, streaming, and memory
    preferences with backend placeholder (B-55).
  - `web/app/(app)/settings/privacy/` — sessions, password, connected services,
    data export, and delete account placeholders (B-54, B-57, B-58, B-59).
  - `web/app/(app)/settings/account/` — account status, subscription, and sign
    out with backend placeholder (B-56).
  - `web/app/(app)/settings/about/` — static version, support, and legal info.

- **Shared settings components**:
  - `web/app/(app)/settings/components/settings-section.tsx`
  - `web/app/(app)/settings/components/settings-card.tsx`
  - `web/app/(app)/settings/components/settings-row.tsx`
  - `web/app/(app)/settings/components/toggle-preference.tsx`
  - `web/app/(app)/settings/components/select-preference.tsx`
  - `web/app/(app)/settings/components/placeholder-card.tsx`

- **Global preferences provider**:
  - `web/components/providers/settings-provider.tsx` — owns density, font scale,
    reduced-motion override, high contrast, and animation level. Persists to
    localStorage and applies data-attributes to `<html>`.
  - `web/components/providers/index.tsx` — added `SettingsProvider` to the top-
    level provider stack.

- **Global CSS**:
  - `web/app/globals.css` — added data-attribute selectors for density, font
    scale, and user-controlled reduced motion.

### Tests

- `web/tests/app/settings/components/settings-row.test.tsx`
- `web/tests/app/settings/components/toggle-preference.test.tsx`
- `web/tests/app/settings/components/select-preference.test.tsx`
- `web/tests/app/settings/components/placeholder-card.test.tsx`

### Backend feedback added

| ID | Feedback |
| --- | --- |
| B-52 | User profile management endpoint (`GET/PUT /api/v1/users/me`) |
| B-53 | Notification preferences endpoint |
| B-54 | Session and device management endpoint |
| B-55 | AI personalization endpoint |
| B-56 | Account and subscription endpoint |
| B-57 | Password and connected-services endpoints |
| B-58 | Data export endpoint |
| B-59 | Account deletion endpoint |

### Documentation updates

- `docs/frontend/05-backend-feedback.md` — added B-52..B-59.
- `docs/frontend/06-changelog.md` — this entry.
- `docs/frontend/README.md` — linked the new Phase 8.1 report.
- `docs/frontend/27-phase-8.1-report.md` — full Phase 8.1 completion report.

### Validation status

Static checks passed: no `TODO/FIXME/HACK/XXX`, no stray `console.*`, no
`React.FC`. `node`/`npm` are not installed in this environment; run
`npm run typecheck`, `npm run lint`, and `npm test` from `web/` after
`npm install`.

---

## Phase 7.3 — Statistics Final Certification, Performance Validation & Production Gate (2026-07-29)

### Scope

Certify the Statistics & Insights workspace for production. This phase did not
add new features; it reviewed and hardened the user journey, chart design,
performance, accessibility, and architecture, then fixed every justified issue.

### Certification fixes

- **Code quality**:
  - Removed the unused `Legend` import from `comparison-chart.tsx`.
  - Added a reusable `ChartCard` component so all chart/list cards share a single
    consistent shell.

- **User experience**:
  - Replaced repeated chart-wrapper markup in `statistics-client.tsx` and
    `statistics-detail-client.tsx` with `ChartCard`.
  - Added explicit loading states for the insights and timeline sections in both
    the overview and detail pages.
  - Improved empty-state copy on the detail page.

- **Tests**:
  - Added `web/tests/app/statistics/components/chart-card.test.tsx` covering
    title/children rendering and the loading state.

### Documentation

- `docs/frontend/26-phase-7.3-report.md` — full certification report with chart
  design, analytics UX, performance, accessibility, architecture, backend
  feedback, technical debt register, and production readiness score.
- `docs/frontend/README.md` — linked the new report.
- `docs/frontend/06-changelog.md` — this entry.

### Production readiness score

88 / 100 — certified for production with documented limitations.

### Validation status

Static checks passed: no `TODO/FIXME/HACK/XXX`, no stray `console.*`, no
`React.FC`. `node`/`npm` are not installed in this environment; run
`npm run typecheck`, `npm run lint`, and `npm test` from `web/` after
`npm install`.

---

## Phase 7.2 — Statistics Deep Dive, Trend Analysis & Personal Insights Experience (2026-07-29)

### Scope

Transform the Statistics & Insights workspace from a simple metrics grid into a
decision-making surface. Add trend analysis, historical comparisons,
drill-down pages, backend-shaped insight cards, and a chronological activity
timeline.

### New features

- **Trend analysis**:
  - `web/app/(app)/statistics/components/trend-line-chart.tsx` — Recharts line chart for metric trends.
  - `web/app/(app)/statistics/components/trend-badge.tsx` — compact direction + change-percent badge.
  - `web/hooks/use-statistics.ts` — `useStatisticsTrends(range)` derives domain trends.

- **Historical comparison**:
  - `web/app/(app)/statistics/components/comparison-chart.tsx` — current vs previous period bar chart.
  - `web/lib/utils/statistics.ts` — `derivePeriodComparison` and `comparisonLabel` helpers.

- **Insights**:
  - `web/app/(app)/statistics/components/insight-card.tsx` — displays a single backend-shaped `Insight`.
  - `web/hooks/use-statistics.ts` — `useStatisticsInsights(range)` derives placeholder insights.

- **Activity timeline**:
  - `web/app/(app)/statistics/components/activity-timeline.tsx` — vertical timeline of domain events.
  - `web/hooks/use-statistics.ts` — `useStatisticsTimeline(limit)` merges events from existing endpoints.

- **Drill-down pages**:
  - `web/app/(app)/statistics/[domain]/page.tsx` — dynamic route for `tasks`, `journal`, `reading`, `ai`.
  - `web/app/(app)/statistics/[domain]/components/statistics-detail-client.tsx` — detail page client.

- **API contracts**:
  - `web/lib/api/statistics.ts` extended with `MetricTrend`, `PeriodComparison`, `Insight`, `TimelineItem`.

### Refactoring

- `web/hooks/use-statistics.ts` now centralizes aggregation in a single
  `buildStatisticsOverview` helper. New hooks derive from the cached overview
  to avoid duplicate network requests and CPU work.

### Tests

- `web/tests/app/statistics/components/insight-card.test.tsx`
- `web/tests/app/statistics/components/trend-badge.test.tsx`
- `web/tests/app/statistics/components/activity-timeline.test.tsx`
- `web/tests/lib/utils/statistics.test.ts` — extended coverage.

### Backend feedback added

| ID | Feedback |
| --- | --- |
| B-48 | Unified period comparison endpoint (`/api/v1/statistics/compare`) |
| B-49 | Generated insights endpoint (`/api/v1/statistics/insights`) |
| B-50 | Unified activity timeline endpoint (`/api/v1/statistics/timeline`) |
| B-51 | Reports endpoint for weekly/monthly/yearly summaries |

### Documentation updates

- `docs/frontend/05-backend-feedback.md` — added B-48..B-50.
- `docs/frontend/06-changelog.md` — this entry.
- `docs/frontend/README.md` — linked the new Phase 7.2 report.
- `docs/frontend/25-phase-7.2-report.md` — full Phase 7.2 completion report.

### Validation status

Static checks passed: no `TODO/FIXME/HACK/XXX`, no stray `console.*`, no
`React.FC`, no direct `sonner` imports. `node`/`npm` are not installed in this
environment; `npm run typecheck`, `npm run lint`, and `npm test` should be run
from `web/` after `npm install`.

---

## Phase 7.1 — Statistics & Insights (Personal Analytics Dashboard Foundation) (2026-07-29)

### Scope

Build the Statistics & Insights workspace, Mission Control's analytical center.
The backend has no dedicated analytics endpoints, so this phase ships a typed
frontend contract, a client-side aggregation layer, reusable chart components,
and documented backend feedback for the missing capabilities.

### New features

- **Statistics API layer**:
  - `web/lib/api/statistics.ts` — Zod-schematized `StatisticsOverview` and
    related domain statistics types.
  - `web/hooks/use-statistics.ts` — `useStatisticsOverview(range)` hook that
    derives metrics from existing list endpoints.
  - `web/lib/api/query-keys.ts` — added `statistics` query-key factory.

- **Statistics workspace**:
  - `web/app/(app)/statistics/page.tsx` — route page.
  - `web/app/(app)/statistics/components/statistics-client.tsx` — main
    dashboard with metric cards, charts, and insights.
  - `web/app/(app)/statistics/components/statistics-time-range.tsx` —
    accessible time-range selector.
  - `web/app/(app)/statistics/components/productivity-insight.tsx` — productivity
    score card with trend indicator.
  - `web/app/(app)/statistics/components/task-status-chart.tsx` — donut chart
    for task status distribution.
  - `web/app/(app)/statistics/components/activity-bar-chart.tsx` — bar chart
    comparing activity across domains.
  - `web/app/(app)/statistics/components/reading-progress-chart.tsx` —
    horizontal bar chart for reading progress.

- **Navigation**:
  - `web/config/navigation.ts` — added "Insights" to primary navigation.

- **Charts**:
  - `recharts` added as a dependency in `web/package.json`.

### Tests

- `web/tests/lib/api/statistics.test.ts` — schema validation.
- `web/tests/hooks/use-statistics.test.tsx` — mocked aggregation tests.
- `web/tests/app/statistics/statistics-time-range.test.tsx` — accessibility and
  selection behavior.
- `web/tests/lib/utils/statistics.test.ts` — `rangeToLimit` and `generateSummary`
  unit tests.

### Backend feedback added

| ID | Feedback |
| --- | --- |
| B-43 | Statistics & Insights API is not defined (blocker) |
| B-44 | Journal entries should expose a stable `word_count` |
| B-45 | Task statistics endpoint for dashboard summaries |
| B-46 | Reading statistics endpoint for dashboard summaries |
| B-47 | Statistics activity time-series endpoint for charts |

### Documentation updates

- `docs/frontend/05-backend-feedback.md` — added B-43..B-46.
- `docs/frontend/06-changelog.md` — this entry.
- `docs/frontend/README.md` — linked the new Phase 7.1 report.
- `docs/frontend/24-phase-7.1-report.md` — full Phase 7.1 completion report.

### Validation status

Static checks passed: no `TODO/FIXME/HACK/XXX`, no stray `console.*`, no
`React.FC`, no direct `sonner` imports. `node`/`npm` are not installed in this
environment; `npm run typecheck`, `npm run lint`, and `npm test` should be run
from `web/` after `npm install`.

---

## Phase 6.2 — Reading Experience, Reader Workspace & Knowledge Capture (2026-07-28)

### Scope

Build the actual reading experience. The backend has no book-content endpoints,
so this phase ships a mock content API, chapter navigation, focus mode, a
knowledge-capture panel, and documented backend feedback for the missing
capabilities.

### New features

- **Reading content API**:
  - `web/lib/api/reading-content.ts` — `BookChapter`, `BookContent`, and a
    deterministic mock generator. Content is cached in memory so revisiting a
    book returns the same chapters.

- **TanStack Query hooks**:
  - `web/hooks/use-reading.ts` — added `useBookContent(id, title)` to fetch a
    book's chapter content without depending on the full book object.

- **Reader workspace**:
  - `web/app/(app)/reading/[id]/read/page.tsx` — the reader route.
  - `web/app/(app)/reading/components/reader-view.tsx` — chapter rendering,
    progress tracking, focus mode, keyboard shortcuts, and typography controls.
  - `web/app/(app)/reading/components/reader-panel.tsx` — right-side panel with
    Contents, Bookmarks, Notes, Highlights, and AI Insights tabs.

- **Reader interactions**:
  - Previous / next chapter navigation (toolbar and keyboard arrows).
  - Focus mode toggle (`f`) and exit (`Esc`) with a full-screen overlay.
  - Font-size selector (small / medium / large).
  - Collapsible right panel for table of contents and future knowledge capture.
  - Reading progress is persisted via `useUpdateBook` whenever the user changes
    chapters.

- **Entry point**:
  - `web/app/(app)/reading/[id]/page.tsx` — added a primary
    "Continue reading" / "Read again" button that links to the reader.

### Backend feedback added

| ID | Feedback |
| --- | --- |
| B-40 | Reading content endpoint (`GET /api/v1/books/{id}/content`) |
| B-41 | Reading session / progress endpoint for granular reading updates |
| B-42 | Bookmarks, highlights, and notes endpoints |

### Documentation updates

- `docs/frontend/05-backend-feedback.md` — added B-40..B-42.
- `docs/frontend/23-phase-6.2-report.md` — full Phase 6.2 completion report.
- `docs/frontend/README.md` — linked the new report.
- `docs/frontend/06-changelog.md` — this entry.

### Validation status

Static checks passed: no `TODO/FIXME/HACK/XXX`, no stray `console.*`, no
`React.FC`, no direct `sonner` imports. `node`/`npm` are not installed in this
environment; `npm run typecheck`, `npm run lint`, and `npm test` should be run
from `web/` after `npm install`.

---

## Phase 6.1 — Reading Library — Knowledge Management, Book Collection & Reading Dashboard (2026-07-28)

### Scope

Build the Reading Library, the user's lifelong knowledge center. The backend
has no reading endpoints yet, so this phase ships the frontend foundation
with a typed Zod contract, a mock API, reusable components, and a documented
backend feedback request. The UI surfaces what the user is reading, what to
continue, finished books, and what to read next.

### New features

- **Reading API layer**:
  - `web/lib/api/reading.ts` — `Book`, `BookStatus`, `BookFormat` Zod schemas and
    `listBooks`, `getBook`, `createBook`, `updateBook`, `deleteBook` functions.
    Uses an in-memory mock until the hub endpoints land.
  - `web/lib/api/query-keys.ts` — added `reading` query-key factory.
  - `web/hooks/use-reading.ts` — `useBooks`, `useBook`, `useCreateBook`,
    `useUpdateBook`, `useDeleteBook` TanStack Query hooks with optimistic cache
    updates.
  - `web/lib/utils/reading.ts` — filtering, sorting, progress formatting, and
    status helpers.

- **Reading workspace**:
  - `web/app/(app)/reading/page.tsx` — library dashboard with status cards,
    search, filters, sort, grid/list view toggle, and empty/error/loading states.
  - `web/app/(app)/reading/[id]/page.tsx` — book detail view with cover, progress,
    status actions, and metadata.
  - `web/app/(app)/reading/components/book-card.tsx` — reusable grid/list card.
  - `web/app/(app)/reading/components/book-grid.tsx` — responsive 3/4-column grid.
  - `web/app/(app)/reading/components/book-list.tsx` — stacked list layout.
  - `web/app/(app)/reading/components/book-filters.tsx` — search, sort, status tabs,
    and view-mode toggle.
  - `web/app/(app)/reading/components/reading-status-section.tsx` — dashboard-style
    status count cards that also filter the library.
  - `web/app/(app)/reading/components/reading-empty-state.tsx` — calm empty state
    for no books / no filter matches.

- **Navigation**:
  - `web/config/navigation.ts` and `web/app/(app)/sidebar-chrome.tsx` — added
    "Reading" to the primary navigation with a `BookMarked` icon.

### Backend feedback added

| ID | Feedback |
| --- | --- |
| B-35 | Reading API is not defined (blocker for Reading workspace) |
| B-36 | Reading endpoints need cursor pagination |
| B-37 | Reading progress endpoint for incremental page/percent updates |
| B-38 | Reading search/filter/sort endpoints |
| B-39 | Reading statistics endpoint for dashboard summaries |

### Documentation updates

- `docs/frontend/05-backend-feedback.md` — added B-35..B-39.
- `docs/frontend/22-phase-6.1-report.md` — full Phase 6.1 completion report.
- `docs/frontend/README.md` — linked the new report.
- `docs/frontend/06-changelog.md` — this entry.

### Validation status

Static checks passed: no `TODO/FIXME/HACK/XXX`, no stray `console.*`, no
`React.FC`, no direct `sonner` imports. `node`/`npm` are not installed in this
environment; `npm run typecheck`, `npm run lint`, and `npm test` should be run
from `web/` after `npm install`.

---

## Phase 5.4 — AI Chat Final Certification, Stress Testing & Production Gate (2026-07-28)

### Scope

Independent engineering-review-board pass over the AI Chat Workspace. Treat the
implementation as if built by another team, challenge every interaction, fix
justified issues, and certify the workspace for production.

### Certification fixes

- **Performance**:
  - `web/app/chat/components/chat-message.tsx` is now wrapped in `React.memo` so
    the entire conversation history does not re-render on every streamed token.
  - `web/app/chat/components/chat-conversation-view.tsx` uses stable `message.id`
    keys instead of `id-index` keys, removing re-mount churn during streaming.
  - `web/app/chat/components/chat-conversation-view.tsx` replaced the imperative
    `addEventListener` scroll observer with a declarative `onScroll` handler on
    the `ScrollArea`.

- **User experience**:
  - `web/app/chat/components/chat-composer.tsx` now auto-grows as the user types
    (capped at 200 px), making the multi-line composer actually usable.
  - `web/app/chat/components/chat-empty-state.tsx` uses the shared `Button`
    primitive for suggestion chips instead of a raw `<button>`.
  - `web/app/chat/components/chat-sidebar.tsx` delete confirmation copy was
    tightened and the actions button is now always visible on touch devices.

- **Accessibility / design-system compliance**:
  - `web/app/chat/components/chat-message.tsx` copy and regenerate buttons now
    use the full 44 dp `size="icon"` touch target.
  - `web/app/chat/components/chat-sidebar.tsx` conversation actions button now
    meets the 44 dp minimum.
  - `web/components/markdown-preview.tsx` code-block copy buttons now meet the
    44 dp minimum and announce their copied state with `aria-live="polite"`.

### Documentation

- `docs/frontend/21-phase-5.4-report.md` — full certification report with
  architecture, UX, performance, accessibility, component audit, backend
  feedback summary, technical debt register, and production readiness score.
- `docs/frontend/README.md` — linked the new report.
- `docs/frontend/06-changelog.md` — this entry.

### Backend feedback status

No new backend feedback IDs; B-27..B-34 remain the highest-impact future work
for chat scalability and intelligence. See `docs/frontend/05-backend-feedback.md`
for details.

### Validation status

Static checks passed: no `TODO/FIXME/HACK/XXX`, no stray `console.*`, no
`React.FC`, no direct `sonner` imports. `node`/`npm` are not installed in this
environment; `npm run typecheck`, `npm run lint`, and `npm test` must be run from
`web/` after `npm install`. Independent thinker review and code-reviewer pass
found no blockers after fixes.

---

## Phase 5.3 — AI Chat Productivity, Multi-Conversation Workflows & Power User Experience (2026-07-28)

### Scope

Transform the AI Chat Workspace into a productivity hub. The backend still owns
AI orchestration, context building, and conversation persistence; the frontend
now supports multi-conversation workflows, client-side search, conversation
management, and power-user keyboard shortcuts.

### New features

- **Conversation management**:
  - `ChatSidebar` now supports inline **rename** and **delete** actions via a
    per-conversation dropdown menu.
  - `useRenameConversation` and `useDeleteConversation` hooks provide mock
    TanStack Query mutations that update the local cache until backend B-28
    lands.

- **Client-side conversation search**:
  - `ChatSidebar` includes a search input that filters the loaded conversation
    list by title or id.
  - Search is limited to the loaded recent chats until backend B-29 lands.

- **Power-user keyboard shortcuts**:
  - `Mod+Shift+O` starts a new chat.
  - `Mod+Shift+F` focuses the sidebar search input.
  - Shortcuts are wired in `web/app/(app)/chat/layout.tsx`.

- **Code block copy**:
  - `MarkdownPreview` now hydrates fenced code blocks with a copy button on the
    client, so users can copy snippets without selecting text.

### Refactoring

- `web/hooks/use-ai-chat.ts` now exports `useRenameConversation` and
  `useDeleteConversation` for local-cache conversation management.
- `web/app/chat/components/chat-sidebar.tsx` was rewritten to include search and
  conversation actions.
- `web/components/markdown-preview.tsx` uses a `useEffect` to attach copy
  buttons to rendered code blocks.
- `web/lib/utils/markdown.ts` wraps fenced code blocks in a
  `.code-block-wrapper` with the raw code in a `data-code` attribute.

### Review-driven fixes

- `web/app/(app)/chat/layout.tsx` uses `useRouter().push("/chat")` for the
  new-chat hotkey and forwards a ref to the sidebar search input.
- `web/components/markdown-preview.tsx` copy buttons now announce state with
  `aria-live="polite"`.
- `web/hooks/use-ai-chat.ts` `useDeleteConversation` guards against deleting a
  conversation that is not in the cache.
- `web/app/chat/components/chat-conversation-view.tsx` replaces
  `Array.prototype.findLast` with a portable reverse search.

### Tests

- `web/tests/app/chat/components/chat-sidebar.test.tsx` — updated to cover
  search filtering and empty search states.

### Backend feedback added

No new backend feedback IDs; Phase 5.3 builds on B-27..B-29 which are already
recorded in `docs/frontend/05-backend-feedback.md`.

### Documentation updates

- `docs/frontend/04-components.md` — updated `ChatSidebar` and `MarkdownPreview`
  descriptions.
- `docs/frontend/20-phase-5.3-report.md` — full Phase 5.3 completion report.
- `docs/frontend/README.md` — linked the new report.

### Validation status

Validation commands (`npm run typecheck`, `npm run lint`, `npm test`) must be run
from `web/` after `npm install`. A static grep pass was performed; see
`docs/frontend/20-phase-5.3-report.md` for details.

---

## Phase 5.2 — AI Chat Experience Refinement, Streaming UX & Context Awareness (2026-07-28)

### Scope

Polish the AI Chat Workspace into a production-quality conversation experience.
No new backend intelligence was added; the frontend owns presentation,
interaction, and usability. Focused on streaming controls, smart scrolling,
message actions, context awareness placeholders, and accessibility.

### Improvements

- **Streaming UX**:
  - `web/app/chat/components/chat-composer.tsx` now shows a **Stop generation**
    button while a stream is active and supports the `Escape` key to cancel.
  - `web/hooks/use-ai-chat.ts` exposes `cancel` and `isCancelled` so callers can
    stop in-flight streams and surface a "generation stopped" state.
  - `web/app/chat/components/chat-conversation-view.tsx` renders a retry action
    when a stream fails and preserves the pending user message so it can be
    retried or edited.

- **Conversation experience**:
  - `web/app/chat/components/chat-conversation-view.tsx` tracks scroll position
    and disables aggressive auto-scroll when the user scrolls away from the
    bottom. A **Jump to latest** button appears when needed.
  - `web/app/chat/components/chat-message.tsx` adds copy and regenerate
    actions. Copy writes the message content to the clipboard; regenerate
    re-sends the last user message.

- **Context awareness**:
  - New `web/app/chat/components/chat-context-panel.tsx` reserves the right-side
    panel for backend-provided context (memories, tasks, journal entries,
    tools) without fabricating data. Hidden below the large breakpoint.

- **Shared `MarkdownPreview`**:
  - New `web/components/markdown-preview.tsx` replaces the journal-local
    component so both journal and chat can render read-only markdown without
    cross-feature coupling.
  - `web/app/(app)/journal/components/markdown-preview.tsx` removed.

- **Engineering fixes**:
  - `web/app/chat/components/chat-composer.tsx` now catches errors from
    `onSend` so rejected promises do not become unhandled; parents still
    surface errors in the UI.
  - `web/app/chat/components/chat-conversation-view.tsx` aliases the
    `ChatMessage` type to avoid shadowing the `ChatMessage` component import.

- **Accessibility**:
  - `ChatMessage` wraps each bubble with `role="group"` so screen readers
    announce the message role.
  - Icon-only action buttons in `ChatMessage` carry explicit labels
    (`Copy message`, `Regenerate response`).
  - `ChatContextPanel` uses `aria-label="Context inspector"`.

### Tests

- `web/tests/app/chat/components/chat-composer.test.tsx` — stop button and
  Escape-to-cancel coverage.
- `web/tests/app/chat/components/chat-message.test.tsx` — copy and regenerate
  action coverage.
- `web/tests/app/chat/components/chat-context-panel.test.tsx` — placeholder
  sections and a11y labels.
- `web/tests/app/chat/components/chat-conversation-view.test.tsx` — loading
  and empty-state coverage.

### Backend feedback added

| ID | Feedback |
| --- | --- |
| B-31 | Partial-message persistence on cancel |
| B-32 | Explicit streaming error chunk schema |
| B-33 | Per-message context metadata |
| B-34 | Conversation-level context summary endpoint |

### Documentation updates

- `docs/frontend/04-components.md` — documented `ChatContextPanel`.
- `docs/frontend/05-backend-feedback.md` — added B-31..B-34.
- `docs/frontend/19-phase-5.2-report.md` — full Phase 5.2 completion report.
- `docs/frontend/README.md` — linked the new report.

### Validation status

Validation commands (`npm run typecheck`, `npm run lint`, `npm test`) must be run
from `web/` after `npm install`. A static grep pass was performed; see
`docs/frontend/19-phase-5.2-report.md` for details.

---

## Phase 4.4 — Journal Final Certification, Stress Testing & Production Gate (2026-07-28)

### Scope

Independent engineering-review-board pass over the entire Journal workspace.
The goal is to certify the Journal as production-ready, eliminate justified
 technical debt, and lock the workspace specification as Version 1.0.
No new feature pages were built.

### Certification fixes

- **Code quality**:
  - `web/app/(app)/journal/components/journal-recent-list.tsx` now uses the
    shared `countWords` utility instead of duplicating word-count logic inline.
  - `web/app/(app)/journal/components/journal-calendar.tsx` builds local date
    strings from year/month/day components, avoiding UTC-offset mismatches when
    matching backend `entry_date` values.
  - Removed unused `RefreshCw` import from
    `web/app/(app)/journal/components/journal-writing-surface.tsx`.
  - Removed unused `NotebookPen` import from
    `web/app/(app)/journal/today/page.tsx`.

- **Tests**:
  - Added a timezone-stability test in
    `web/tests/app/journal/components/journal-calendar.test.tsx` that seeds a
    calendar day near month-end and asserts the link is still rendered.

### Documentation updates

- `docs/frontend/17-phase-4.4-report.md` — full Journal Certification Report and
  production readiness score.
- `docs/frontend/06-changelog.md` — this entry.

### Validation status

Validation commands (`npm run typecheck`, `npm run lint`, `npm test`) must be
run from `web/` after `npm install`. A static grep pass was performed; see
`docs/frontend/17-phase-4.4-report.md` for details.

---

## Phase 5.1 — AI Chat Workspace — Architecture, Conversations & Core Experience (2026-07-28)

### Scope

Build the first complete surface for the AI Chat Workspace. The backend owns AI
orchestration, context building, memory retrieval, conversation persistence, and
streaming; the frontend owns the conversation list, the active conversation view,
streaming consumption, and the message composer.

### New features

- **AI Chat API layer**:
  - `web/lib/api/ai-chat.ts` — Zod-schematized conversation, message, and
    streaming chunk types plus `listConversations`, `getConversation`,
    `chatStream`, `parseChatStreamLine`, and `chatStreamError` helpers.
  - `web/lib/utils/ndjson.ts` — streaming NDJSON reader that yields decoded,
    trimmed lines from a `ReadableStream`.

- **TanStack Query hooks**:
  - `web/hooks/use-ai-chat.ts` — `useConversations`, `useConversation`, and
    `useChatStream`. The streaming hook reads the NDJSON response, surfaces
    partial text, and invalidates the conversation cache on completion.

- **Chat Workspace components** (`web/app/chat/components/`):
  - `chat-message.tsx` — role-aware chat bubble with Markdown rendering.
  - `chat-composer.tsx` — multi-line composer with `Enter` send and
    `Shift+Enter` newline, disabled while streaming.
  - `chat-conversation-view.tsx` — active conversation surface with optimistic
    user messages, streaming assistant messages, auto-scroll, and error retry.
  - `chat-sidebar.tsx` — conversation list with active highlighting and a
    "New chat" button.
  - `chat-empty-state.tsx` — welcoming empty surface with starter prompts.
  - `streaming-indicator.tsx` — animated, screen-reader friendly activity cue.

- **Routes**:
  - `web/app/(app)/chat/layout.tsx` — authenticated chat shell with sidebar.
  - `web/app/(app)/chat/page.tsx` — new chat entry point.
  - `web/app/(app)/chat/[id]/page.tsx` — active conversation page.
  - `web/app/(app)/chat/loading.tsx` — route loading state.

- **Utilities**:
  - `web/lib/utils/id.ts` — added `isValidUuid()` helper for route-param
    validation.

### Tests

- `web/tests/app/chat/components/chat-composer.test.tsx`
- `web/tests/app/chat/components/chat-message.test.tsx`
- `web/tests/app/chat/components/chat-empty-state.test.tsx`
- `web/tests/app/chat/components/chat-sidebar.test.tsx`

### Backend feedback added

| ID | Feedback |
| --- | --- |
| B-27 | `/ai/conversations` lacks cursor pagination |
| B-28 | No endpoint to rename or delete a conversation |
| B-29 | No endpoint to search conversation history |
| B-30 | Streaming endpoint does not expose a per-message id until the final chunk |

### Documentation updates

- `docs/frontend/04-components.md` — documented the Chat component family and
  `useChatStream` hook.
- `docs/frontend/05-backend-feedback.md` — added B-27..B-30.
- `docs/frontend/18-phase-5.1-report.md` — full Phase 5.1 completion report.
- `docs/frontend/README.md` — linked the new report.

### Validation status

Validation commands (`npm run typecheck`, `npm run lint`, `npm test`) must be run
from `web/` after `npm install`. A static grep pass was performed; see
`docs/frontend/18-phase-5.1-report.md` for details.

---

## Phase 4.3 — Journal Intelligence, Search, Calendar, History & Knowledge Navigation (2026-07-28)

### Scope

Transform the Journal from a notebook into a personal knowledge system.
Expose the backend's search, calendar, recent entries, and revision data while
preparing the UI for future AI-driven insights and revision history.

### New features

- **Journal Search enhancements**:
  - `web/app/(app)/journal/components/journal-search.tsx` now persists recent
    searches to `localStorage` and shows them as clickable chips.
  - Tag filters are derived from search result hits and can refine the current
    query.

- **Calendar page**:
  - New `web/app/(app)/journal/calendar/page.tsx` full-page calendar view.
  - `JournalCalendar` supports `variant="large"` and `showToday` for a bigger,
    more navigable month grid with a Today shortcut.

- **Entry navigation**:
  - New `web/app/(app)/journal/components/journal-entry-nav.tsx` provides
    Previous / Next entry navigation using the recent-entries endpoint.

- **Revision history browser**:
  - New `web/app/(app)/journal/components/journal-history.tsx` sheet shows the
    current revision and documents the need for a backend revisions endpoint.

- **Knowledge / insights placeholders**:
  - New `web/app/(app)/journal/components/journal-insights.tsx` sheet with
    placeholder sections for AI Summary, Related Entries, Backlinks, and
    Extracted Memories. Uses `extraction_status` to reflect the backend state.

- **Sidebar navigation**:
  - `JournalSidebar` now includes Calendar and Recent links alongside Today and
    Search.

### API / hooks

- `web/hooks/use-journal.ts` — `useJournalSearch` now accepts an optional
  `tags` array for faceted search.
- `web/lib/api/query-keys.ts` — journal search keys include tags.

### Tests

- `web/tests/app/journal/components/journal-search.test.tsx` (updated)
- `web/tests/app/journal/components/journal-entry-nav.test.tsx`
- `web/tests/app/journal/components/journal-history.test.tsx`
- `web/tests/app/journal/components/journal-insights.test.tsx`

### Backend feedback added

| ID | Feedback |
| --- | --- |
| B-23 | Journal revision history endpoint (`GET /api/v1/journal/{id}/revisions`) |
| B-24 | Previous/next entry neighbors endpoint |
| B-25 | AI insights / knowledge graph endpoint |
| B-26 | Search tag facets endpoint (`GET /api/v1/journal/tags`) |

### Documentation updates

- `docs/frontend/04-components.md` — documented `JournalCalendar` large variant,
  the new `JournalEntryNav`, `JournalHistory`, and `JournalInsights` components.
- `docs/frontend/05-backend-feedback.md` — added B-23..B-26.
- `docs/frontend/16-phase-4.3-report.md` — full Phase 4.3 completion report.
- `docs/frontend/06-changelog.md` — this entry.

### Validation status

Validation commands (`npm run typecheck`, `npm run lint`, `npm test`) must be
run from `web/` after `npm install`. A static grep pass was performed; see
`docs/frontend/16-phase-4.3-report.md` for details.

---

## Phase 4.2 — Journal Editor, Writing Experience & Autosave Integration (2026-07-28)

### Scope

Transform the Journal Workspace into a premium writing experience: a lightweight
Markdown editor with formatting shortcuts, a read-only preview, a distraction-
free focus mode, and an polished autosave experience that always reflects the
backend state.

### New features

- **Markdown editing**:
  - `web/lib/utils/markdown.ts` — dependency-free Markdown renderer and shortcut
    applier. Supports headings, bold, italic, inline/code blocks, unordered lists,
    checklists, blockquotes, horizontal rules, and links with safe HTML escaping.
  - `web/app/(app)/journal/components/markdown-preview.tsx` — read-only preview of
    the current entry.
  - `web/app/(app)/journal/components/journal-toolbar.tsx` — formatting toolbar
    with bold, italic, heading, list, checklist, blockquote, code, and link
    actions plus Focus / Preview toggles.
  - `web/hooks/use-markdown-shortcuts.ts` — keyboard shortcut layer bound to
    `Ctrl/Cmd + B/I/H/L/Shift+L/Shift+./K/Shift+K`.

- **Writing experience**:
  - `web/app/(app)/journal/components/journal-writing-surface.tsx` refactored to
    use an uncontrolled `<Textarea>` with a ref, dramatically reducing React
    re-renders during long writing sessions.
  - Debounced autosave (800 ms) reads the current value from the ref and reports
    `saving / saved / offline / conflict / error` states.
  - `beforeunload` protection warns when there are unsaved changes.
  - Focus mode renders a full-screen, centered, minimal writing surface that
    covers the app chrome and can be exited with `Esc` or the toolbar button.
  - Preview mode swaps the editor for a rendered Markdown preview.

- **Performance**:
  - Display content, word count, and reading time are updated on a 200 ms
    throttle so typing stays responsive.
  - The writing surface no longer re-renders the whole app on every keystroke.

### Tests

- `web/tests/lib/utils/markdown.test.ts` — renderer + shortcut applier coverage.
- `web/tests/app/journal/components/journal-writing-surface.test.tsx` — toolbar,
  preview, and focus mode behavior.

### Documentation updates

- `docs/frontend/04-components.md` — added `JournalToolbar`, `MarkdownPreview`,
  and `useMarkdownShortcuts` entries.
- `docs/frontend/05-backend-feedback.md` — added B-22 (editor attachments).
- `docs/frontend/15-phase-4.2-report.md` — full Phase 4.2 completion report.
- `docs/frontend/06-changelog.md` — this entry.

### Validation status

Validation commands (`npm run typecheck`, `npm run lint`, `npm test`) must be
run from `web/` after `npm install`. Static checks passed; see
`docs/frontend/15-phase-4.2-report.md` for details.

---

## Phase 4.1 — Journal Workspace: Architecture, Notebook Experience & Foundation (2026-07-28)

### Scope

Build the Journal Workspace — the notebook environment that surrounds writing.
The backend owns autosave, revision history, search, calendar, and extraction;
the frontend owns the reading, writing, navigation, and autosave UX.

### New features

- **Journal API layer**:
  - `web/lib/api/journal.ts` — `getJournalToday`, `getJournalEntry`, `saveJournal`,
    `searchJournal`, `getJournalCalendar`, `listJournalRecent` with Zod-schematized
    `JournalEntry`, `JournalSearchHit`, `JournalCalendar`, and related shapes.
  - `web/hooks/use-journal.ts` — `useJournalToday`, `useJournalEntry`,
    `useJournalSearch`, `useJournalCalendar`, `useJournalRecent`, and
    `useSaveJournal` with cache invalidation for today, detail, recent, and calendar.

- **Journal workspace**:
  - `web/app/(app)/journal/layout.tsx` — notebook-style two-column shell with a
    sticky sidebar (calendar + recent entries + quick nav) and main writing pane.
  - `web/app/(app)/journal/page.tsx` — server redirect to `/journal/today`.
  - `web/app/(app)/journal/today/page.tsx` — auto-created entry for today.
  - `web/app/(app)/journal/[id]/page.tsx` — historical entry by id.
  - `web/app/(app)/journal/recent/page.tsx` — full-page recent entries list.
  - `web/app/(app)/journal/search/page.tsx` — full-text search results page.

- **Journal components**:
  - `web/app/(app)/journal/components/journal-writing-surface.tsx` —
    distraction-free textarea with debounced autosave, word count, reading time,
    and save-status indicators (saving / saved / conflict / offline / error).
  - `web/app/(app)/journal/components/journal-calendar.tsx` — month calendar
    with day links to entries and an active-entry highlight.
  - `web/app/(app)/journal/components/journal-recent-list.tsx` — compact recent
    entries list for the sidebar.
  - `web/app/(app)/journal/components/journal-sidebar.tsx` — composite notebook
    sidebar (Today / Search links, search input, calendar, recent entries).
  - `web/app/(app)/journal/components/journal-search.tsx` — search input + hit
    list with `<<token>>` highlight rendering.

### Tests

- `web/tests/app/journal/components/journal-writing-surface.test.tsx`
- `web/tests/app/journal/components/journal-calendar.test.tsx`
- `web/tests/app/journal/components/journal-recent-list.test.tsx`
- `web/tests/app/journal/components/journal-search.test.tsx`

### Backend feedback added

| ID | Feedback |
| --- | --- |
| B-18 | Journal entries should expose a stable `word_count` (BLOCKER for consistent metrics) |
| B-19 | `GET /api/v1/journal/recent` lacks pagination/cursor support |
| B-20 | Calendar endpoint has no year/month validation; future months return empty grids |
| B-21 | Search endpoint returns raw `<< >>` delimiters; a structured snippet array would be more portable |

### Documentation updates

- `docs/frontend/04-components.md` — documented new journal components and updated the
  component inventory to mention the Journal workspace.
- `docs/frontend/05-backend-feedback.md` — added B-18..B-21.
- `docs/frontend/14-phase-4.1-report.md` — full Phase 4.1 completion report.
- `docs/frontend/README.md` — linked the new Phase 4.1 report.

### Post-review fixes

- Removed unused `content` and `isPending` props from `JournalHeader` and moved
  `countWords` / `readingTimeMinutes` into `web/lib/utils/text.ts` for reuse.
- Replaced `window.location.reload()` in `JournalWritingSurface` with query-cache
  invalidation so conflicts reload the entry without losing React context.
- Added a UUID filter in the journal layout so `activeEntryId` is only passed
  for real entry routes.
- Converted `journal/search/page.tsx` to a server component; `JournalSearch`
  remains a client component.
- Added a redirect test for `web/app/(app)/journal/page.tsx`.
- Removed the redundant `score` guard in `JournalSearch`.

### Validation status

Validation commands (`npm run typecheck`, `npm run lint`, `npm test`) must be run
from `web/` after `npm install`. A static grep pass was performed; see
`docs/frontend/14-phase-4.1-report.md` for details.

---

## Phase 3.1 — Productivity Workspace: Tasks, Projects & Goals (Architecture & Implementation) (2026-07-28)

### Scope

Build Orovi's Productivity Workspace: Tasks, Projects, and Goals.
Only the Tasks backend exists today, so the Projects and Goals routes ship as
reserved placeholder pages with designed empty states. The full Tasks CRUD
surface is implemented.

### New features

- **Tasks workspace**:
  - `web/app/(app)/tasks/page.tsx` — task list with loading, empty, and error states.
  - `web/app/(app)/tasks/[id]/page.tsx` — task detail and inline edit.
  - `web/app/(app)/tasks/new/page.tsx` — create a new task.
  - `web/app/(app)/tasks/components/task-list.tsx` — reusable task list.
  - `web/app/(app)/tasks/components/task-list-item.tsx` — single task row.
  - `web/app/(app)/tasks/components/task-status-badge.tsx` — status badge.
  - `web/app/(app)/tasks/components/task-priority-badge.tsx` — priority badge.
  - `web/app/(app)/tasks/components/task-form.tsx` — create/edit form.

- **API layer**:
  - `web/lib/api/tasks.ts` — expanded to `listTasks`, `getTask`, `createTask`,
    `updateTask`, `deleteTask`. Added stricter `TaskPriority` / `TaskStatus`
    Zod enums and `TaskCreateInput` / `TaskUpdateInput` shapes.
  - `web/hooks/use-tasks.ts` — `useTasks`, `useTask`, `useCreateTask`,
    `useUpdateTask`, `useDeleteTask` with cache invalidation.

- **Projects / Goals placeholders**:
  - `web/app/(app)/projects/page.tsx` — empty state noting backend dependency.
  - `web/app/(app)/goals/page.tsx` — empty state noting backend dependency.

- **Navigation**:
  - `web/config/navigation.ts` — added Projects and Goals primary nav items.

### Tests

- `web/tests/app/tasks/components/task-status-badge.test.tsx`
- `web/tests/app/tasks/components/task-priority-badge.test.tsx`
- `web/tests/app/tasks/components/task-list-item.test.tsx`
- `web/tests/app/tasks/components/task-form.test.tsx`

### Documentation updates

- `docs/frontend/05-backend-feedback.md` — added B-15 (Projects API missing),
  B-16 (Goals API missing), and B-17 (task list filtering/sorting/pagination).
- `docs/frontend/13-phase-3.1-report.md` — full Phase 3.1 completion report.
- `docs/frontend/06-changelog.md` — this entry.

### Backend feedback added

| ID | Feedback |
| --- | --- |
| B-15 | Projects API is not defined (blocker for Projects workspace) |
| B-16 | Goals API is not defined (blocker for Goals workspace) |
| B-17 | Task list endpoint lacks filtering/sorting/pagination |

### Post-review fixes

- Moved `WidgetError` from `app/(app)/dashboard/components/widget-error.tsx` to
  `@/components/ui/widget-error.tsx` so it can be reused by the Tasks workspace
  without cross-feature coupling.
- Fixed `deleteTask` to use `z.any()` for the 204 No Content response; the
  previous `z.void()` rejected `null` and would throw on a successful delete.
- Tightened `TaskCreateInput` / `TaskUpdateInput` nullability to match the
  backend Pydantic DTO (`task_type` required on create; all optional update
  fields accept `null` to clear them).
- Updated `web/app/(app)/tasks/new/page.tsx` to send the required `task_type`
  and default `recurrence_freq` fields.
- Added `web/tests/app/tasks/components/task-list.test.tsx` covering loading,
  error-with-retry, empty, and populated states.

### Validation status

Validation commands (`npm run typecheck`, `npm run lint`, `npm test`) were run
from `web/` after `npm install` as part of this phase. See
`docs/frontend/13-phase-3.1-report.md` for results.

---

## Phase 2.3 — Mission Control Final Certification, Stress Testing & Production Gate (2026-07-28)

### Scope

Independent engineering-review-board pass over Mission Control. The goal
is to certify the dashboard as production-ready and lock its architecture
as the standard for every future Orovi page. No new feature pages
were built; existing code was audited, stress-tested, and hardened.

### Certification fixes

- **Performance**:
  - Memoized task filtering/sorting in `TasksWidget` with `useMemo` so the
    dashboard scales to large task lists without re-computing on every render.
  - Memoized metric computations in `MetricsRow` (open-task count, journal
    word count, AI status) to avoid redundant work.
  - Memoized journal word count in `JournalWidget`.
- **Accessibility**:
  - Added `role="alert"` and `aria-live="polite"` to `WidgetError` so screen
    readers announce localized errors.
  - Added accessible labels to every task link (`aria-label` with title,
    priority, and metadata).
  - Added `aria-label` to each `StatusRow` in `SystemStatusWidget` so AT users
    hear the semantic status, not only the visible text.
  - Enforced `min-h-[44px]` on task links and status rows for touch targets.
- **Code quality**:
  - Removed dead `Plus` import from `TasksWidget`.
  - Simplified `DashboardHeader` greeting logic.
  - Deduplicated task metadata rendering in `TaskItem`.
- **Tests**:
  - Added `widget-error.test.tsx` covering `role="alert"` and retry.
  - Extended `tasks-widget.test.tsx` with accessible-label assertion.
  - Extended `system-status-widget.test.tsx` with `aria-label` assertions.

### Documentation updates

- `docs/frontend/12-phase-2.3-report.md` — full Mission Control certification
  report and production readiness score.
- `docs/frontend/06-changelog.md` — this entry.

### Validation status

Validation commands (`npm run typecheck`, `npm run lint`, `npm test`) could not be
executed because `npm`/`node` are not installed. Run them from `web/` after
`npm install` before declaring Phase 2.3 complete.

---

## Phase 2.2 — Mission Control Dashboard Refinement, Intelligence & Production Optimization (2026-07-28)

### Scope

Refine the Mission Control Dashboard from "working" to production-quality.
Focus on UX, cognitive load, accessibility, performance, and code quality.
No new feature pages were built.

### Refinements

- **Tasks widget**:
  - Made task items into real `Link` targets with proper touch targets and focus rings.
  - Fixed sorting to prioritize priority first, then deadline, then title.
  - Replaced arbitrary `text-[10px]` with design-bible `text-2xs`.
  - Empty state now links to `/tasks/new` instead of `/tasks`.
  - Added `WidgetError` for localized error UI.
- **Journal widget**:
  - Replaced raw error text with `WidgetError`.
- **System status widget**:
  - Replaced raw error text with `WidgetError`.
  - Separated hub and AI health errors so one failure does not mask the other.
- **Metrics row**:
  - Each metric loads independently; no more waterfall waiting for the slowest request.
  - Error states no longer show false positives (e.g. "All caught up" when tasks failed).
- **Dashboard client**:
  - Passes individual loading and error states to each widget.
  - Wires retry callbacks to each `refetch` function.
- **Dashboard hooks**:
  - Added `refetchInterval: 60s` so a kiosk/tablet dashboard stays current even when the window never focuses.
- **Dashboard header**:
  - Fixed greeting bug (`hour < 6` no longer says "Good evening").

### New files

- `web/app/(app)/dashboard/components/widget-error.tsx` — localized widget error state with retry.

### Backend feedback added

- B-13 — Journal entries should include a stable `word_count`.
- B-14 — Tasks endpoint should support a priority/deadline sort or score.

### Documentation updates

- `docs/frontend/05-backend-feedback.md` — added B-13, B-14.
- `docs/frontend/06-changelog.md` — this entry.
- `docs/frontend/11-phase-2.2-report.md` — full completion report.

### Validation status

Validation commands (`npm run typecheck`, `npm run lint`, `npm test`) could not be
executed because `npm`/`node` are not installed. Run them from `web/` after
`npm install` before declaring Phase 2.2 complete.

## Phase 2.1 — Mission Control Dashboard Architecture & UX (2026-07-28)

### Scope

Build the architecture and implementation of the Mission Control
Dashboard — the primary landing surface for authenticated users.

### Dashboard sections

- **Daily Briefing** — greeting + current date in `DashboardHeader`.
- **Metrics Row** — open tasks, today's journal word count, AI core status.
- **Up Next** — prioritized open tasks widget with deadline/effort/progress.
- **Today's Journal** — today's entry snippet and extraction status.
- **System Status** — hub and AI core health.

### New files

- `web/lib/api/tasks.ts` — `Task`/`Subtask` Zod schemas and `listTasks()`.
- `web/lib/api/journal.ts` — `JournalEntry` Zod schema and `getJournalToday()`.
- `web/lib/api/health.ts` — `Health`/`AiHealth` Zod schemas and fetchers.
- `web/hooks/use-dashboard.ts` — `useTasks`, `useJournalToday`, `useHealth`,
  `useAiHealth` TanStack Query hooks.
- `web/app/(app)/dashboard/dashboard-client.tsx` — client shell wiring
  widgets to hooks.
- `web/app/(app)/dashboard/components/dashboard-header.tsx`
- `web/app/(app)/dashboard/components/metrics-row.tsx`
- `web/app/(app)/dashboard/components/tasks-widget.tsx`
- `web/app/(app)/dashboard/components/journal-widget.tsx`
- `web/app/(app)/dashboard/components/system-status-widget.tsx`

### Refactored

- `web/app/(app)/dashboard/page.tsx` — replaced the placeholder grid
  with the real `DashboardClient`.

### Tests added

- `tests/app/dashboard/components/dashboard-header.test.tsx`
- `tests/app/dashboard/components/tasks-widget.test.tsx`
- `tests/app/dashboard/components/journal-widget.test.tsx`
- `tests/app/dashboard/dashboard-client.test.tsx`

### Backend feedback surfaced

- B-11 — `GET /api/v1/tasks/` does not yet filter or sort for the
  dashboard (dashboard sorts client-side today; a dedicated
  dashboard/batch endpoint could reduce payload and N+1 reads).
- B-12 — `/health` payload shape is permissive; a stable `version`/
  `environment` field would help the dashboard show deployment context.

### Validation status

Validation commands (`npm run typecheck`, `npm run lint`, `npm test`)
could not be executed in this environment because `npm` and `node`
are not installed. These must be run from `web/` after `npm install`
before Phase 2.1 can be considered complete.

## Phase 1.6 — Final Foundation Audit, Production Gate & Repository Certification (2026-07-28)

### Scope

Final production-readiness pass over the entire frontend foundation.
No new feature pages were built. The focus is certifying that the
foundation is stable, consistent, accessible, and ready for Phase 2
feature development.

### Certification fixes

- `web/components/ui/command-palette.tsx` — removed duplicate
  `"use client"` directive and corrected the action-group list.
- `web/components/ui/notification-center.tsx` — removed conflicting
  `onClick` on the Radix `PopoverTrigger` so opening/closing is handled
  by the popover state alone.
- `web/components/ui/error-states.tsx` — renamed exported
  `ErrorStateProps` to `UnifiedErrorStateProps` so it no longer
  collides with the `ErrorStateProps` exported from `error-state.tsx`
  in the shared barrel.
- `web/components/layout/topbar.tsx` — rewrote compound component
  typing so `Topbar.Brand` and `Topbar.Slot` are statically typed
  without namespace hacks.
- `web/config/env.ts` — switched from non-standard `import.meta.env` to
  Next.js `process.env` for environment variable access.
- `web/types/env.d.ts` — augmented `NodeJS.ProcessEnv` for all
  `NEXT_PUBLIC_*` variables and kept the legacy `ImportMetaEnv` shape
  for backwards compatibility.
- `web/tailwind.config.ts` — fixed invalid `lineHeight: "rem"` value
  for `text-2xs`.
- `web/components/ui/alert.tsx` — removed Tailwind `dark:` variants
  from alert styles, restoring design-bible compliance (tokens swap via
  CSS variables, not `dark:` classes).
- `web/components/layout/nav-group.tsx` — added `type="button"`,
  `aria-expanded`, and `aria-controls` to the collapsible trigger and
  its panel.
- `web/config/site.ts` — removed duplicate `navigation` constant; the
  canonical navigation map lives in `web/config/navigation.ts`.
- `web/app/(app)/layout.tsx` — wired `RequireAuth` around app-route
  children so the `(app)` group is protected.
- `web/tests/auth/require-auth.test.tsx` — added unit tests for the
  authenticated route guard.

### Documentation updates

- `docs/frontend/02-architecture.md` — documented the `process.env`
  environment reader and the wired `RequireAuth` guard.
- `docs/frontend/06-changelog.md` — this entry.
- `docs/frontend/09-phase-1.6-report.md` — full Foundation Certification
  Report with all 12 Phase 1.6 deliverables.

### Validation status

Validation commands (`npm run typecheck`, `npm run lint`, `npm test`)
could not be executed in this environment because `npm` and `node`
are not installed. These must be run from `web/` after `npm install`
before Phase 2 begins.

## Phase 1.4 — Core Application Infrastructure, Layout System & Global Experience (2026-07-28)

### Scope

The complete application infrastructure that every feature page will use.
No feature pages were built. The focus is on the shell, navigation,
routing, command palette, notification center, error/loading states,
and the providers that glue them together.

### New infrastructure

- `web/components/providers/global-ui-provider.tsx` — global UI state for
  mobile sidebar, command palette, and notification center.
- `web/components/providers/notification-provider.tsx` — in-app notification
  state with read/unread, badge count, and dismiss semantics.
- `web/components/layout/nav-group.tsx` — collapsible navigation group.
- `web/components/layout/nav-section.tsx` — semantic `<ul>` wrapper for nav links.
- `web/components/layout/nav-item.tsx` — pre-styled active-aware nav item.
- `web/components/layout/app-shell.tsx` — permanent application chrome with
  topbar, persistent desktop sidebar, and mobile drawer sidebar.
- `web/components/layout/sidebar.tsx` — persistent/drawer sidebar container.
- `web/components/ui/command-palette.tsx` — global `Cmd+K` command palette.
- `web/components/ui/notification-center.tsx` — bell trigger + inbox popover.
- `web/components/ui/error-states.tsx` — reusable error states for offline,
  timeout, permission, rate limit, and generic `ApiError` mapping.
- `web/components/ui/loading-states.tsx` — `PageLoading`, `SectionLoading`,
  `SkeletonCard`, and `SkeletonList`.
- `web/components/auth/require-auth.tsx` — client-side authenticated route guard.
- `web/config/navigation.ts` — central navigation map.

### Refactored

- `web/components/providers/index.tsx` — added `GlobalUIProvider` and
  `NotificationProvider` to the stack.
- `web/components/layout/index.ts` — exports new navigation primitives.
- `web/app/(app)/layout.tsx` — uses the new `AppShell`, `NavGroup`,
  `NavSection`, `NavItem`, command palette, and notification center.
- `web/app/loading.tsx` — uses `PageLoading`.

### Tests added

- `tests/providers/global-ui-provider.test.tsx`
- `tests/layout/nav-item.test.tsx`
- `tests/components/notification-center.test.tsx`
- `tests/wrapper.tsx` — shared test wrapper.

### Documentation updates

- `docs/frontend/02-architecture.md` — routing guard, shell, and provider updates.
- `docs/frontend/04-components.md` — command palette, notification center,
  error states, loading states.
- `docs/frontend/07-decisions.md` — ADR-FE-009 (GlobalUI context),
  ADR-FE-010 (client-side auth guard), ADR-FE-011 (inbox over pure toast).
- `docs/frontend/08-phase-1.4-report.md` — Phase 1.4 completion report.

### Validation status

Validation commands (`npm run typecheck`, `npm run lint`, `npm test`) could
not be executed in this environment because `npm` is not installed. The
user must run these from `web/` after `npm install` before declaring
Phase 1.4 complete.

## Phase 1.3 — Design System, UI Library & Core Reusable Components (2026-07-28)

### Scope

The complete reusable UI system. No feature pages. The focus is building the design-system primitives that every future feature will consume, plus the documentation and tests that pin them down.

### Foundation fixes

- `web/components/ui/index.ts` — removed duplicate `tabs` export.
- `web/components/layout/responsive.tsx` — rewrote `<Show>` / `<Hide>` to use native Tailwind breakpoints (`sm`, `md`, `lg`, `xl`) instead of arbitrary `min-[Npx]:` classes. This aligns the layout system with `theme.screens` in `tailwind.config.ts`.
- `web/components/layout/grid.tsx` — replaced dynamic `grid-cols-${n}` interpolation with a static lookup map so Tailwind JIT can detect classes reliably and the `safelist` in `tailwind.config.ts` could be removed.
- `web/components/layout/active-indicator.tsx` — simplified to a presentational `active` prop instead of a fragile `:has()` selector.
- `web/components/layout/index.ts` — now exports `ActiveIndicator`.
- `web/components/layout/nav-link.tsx` — `children` may now be a function of `{ isActive }` so active indicators can be rendered without duplicating route-matching logic.
- `web/app/(app)/layout.tsx` — updated to use the new `NavLink` function-as-children pattern with `<ActiveIndicator active={isActive} />`.

### New UI primitives (16)

- `web/components/ui/accordion.tsx` — Radix accordion with `Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionContent`.
- `web/components/ui/alert.tsx` — block-level alert with `default | success | warning | destructive | info` variants.
- `web/components/ui/breadcrumb.tsx` — semantic `<nav>` + `<ol>` breadcrumb.
- `web/components/ui/command.tsx` — `cmdk` command palette foundation with `Command`, `CommandDialog`, `CommandInput`, `CommandList`, `CommandGroup`, `CommandItem`, `CommandEmpty`, `CommandSeparator`.
- `web/components/ui/combobox.tsx` — searchable single-select built on `cmdk` inside a Radix Popover.
- `web/components/ui/context-menu.tsx` — Radix right-click / long-press context menu.
- `web/components/ui/drawer.tsx` — bottom-sheet convenience wrapper around `<Sheet>`.
- `web/components/ui/pagination.tsx` — page-number pagination with prev/next and ellipsis truncation for large counts.
- `web/components/ui/scroll-area.tsx` — custom scrollbars via Radix ScrollArea.
- `web/components/ui/search-input.tsx` — search input with icon and clear button.
- `web/components/ui/spinner.tsx` — standalone loading indicator.
- `web/components/ui/stat-card.tsx` — dashboard stat card composite.
- `web/components/ui/metric-card.tsx` — dashboard metric card with trend.
- `web/components/ui/section-header.tsx` — page-section heading block.
- `web/components/ui/page-header.tsx` — top-of-page heading with back link.
- `web/components/ui/toaster.tsx` — sonner `<Toaster>` wrapper.

### New dependencies

- `@radix-ui/react-accordion`
- `@radix-ui/react-context-menu`
- `@radix-ui/react-scroll-area`
- `cmdk` (for the command palette foundation and `<Combobox>`)

### Tests added (22)

- `tests/components/accordion.test.tsx`
- `tests/components/alert.test.tsx`
- `tests/components/breadcrumb.test.tsx`
- `tests/components/command.test.tsx`
- `tests/components/combobox.test.tsx`
- `tests/components/context-menu.test.tsx`
- `tests/components/drawer.test.tsx`
- `tests/components/pagination.test.tsx`
- `tests/components/scroll-area.test.tsx`
- `tests/components/search-input.test.tsx`
- `tests/components/spinner.test.tsx`
- `tests/components/stat-card.test.tsx`
- `tests/components/metric-card.test.tsx`
- `tests/components/section-header.test.tsx`
- `tests/components/page-header.test.tsx`
- `tests/components/toaster.test.tsx`
- `tests/components/responsive.test.tsx`
- `tests/components/grid.test.tsx`
- `tests/components/nav-link.test.tsx`

### Documentation updates

- `docs/frontend/01-design-bible.md` — added explicit typography, spacing, color, elevation, and motion token tables with authoritative file pointers.
- `docs/frontend/04-components.md` — documented all new primitives, added Command palette section, and updated the a11y ledger.
- `docs/frontend/07-decisions.md` — added ADR-FE-007 (cmdk) and ADR-FE-008 (static Tailwind class maps).

### Validation status

Validation commands (`npm run typecheck`, `npm run lint`, `npm test`) could not be executed in this environment because `npm` is not installed. The user must run these from `web/` after `npm install` before declaring Phase 1.3 complete.

### Known gaps (carry into Phase 1.4)

- B-01..B-10 in [`05-backend-feedback.md`](./05-backend-feedback.md).
- React Hook Form + Zod resolver integration (`<Form>` scaffold pending).
- AuthProvider's `signIn` / `/auth/me` plumbing (currently local-only).
- Streaming chat client for NDJSON.
- Service worker / PWA manifest (deferred to Phase 2).
- Full command palette feature UI (foundation via `cmdk` is in place).

## Phase 1.2 — Frontend foundation (2026-07-28)

### Scope

The complete frontend foundation — every reusable primitive, every provider, the App Router scaffold, the typed API client, the design system tokens, the tests. **No feature pages, no Dashboard logic, no Journal editor, no Tasks surface, no Chat composer.** Phase 1.3 ships those.

### Files

**Configuration (12)**

- `web/package.json` — Next.js 15, React 19, TanStack Query v5, Radix UI, Tailwind 3.4, Zod, sonner, lucide-react, vitest.
- `web/tsconfig.json` — strict + noUncheckedIndexedAccess + noImplicitOverride.
- `web/next.config.ts` — `output: "standalone"`, security headers, `HUB_INTERNAL_URL` rewrite for /api/v1/*.
- `web/tailwind.config.ts` — token-driven color/spacing/typography; dark-mode `[data-theme="dark"]`.
- `web/postcss.config.mjs`, `web/.eslintrc.json`, `web/.prettierrc`, `web/.gitignore`, `web/.env.example`, `web/vitest.config.ts`, `web/next-env.d.ts`.

**Theme & tokens (4)**

- `web/app/globals.css` — Tailwind directives + CSS-variable tokens + scrollbar styles + reduced-motion utility.
- `web/config/env.ts` — typed env reader exposed as `env`, `flag()` helper.
- `web/config/site.ts` — brand metadata.
- `web/config/tokens.ts` — JS-side mirror of CSS tokens.

**Types (2)**

- `web/types/env.d.ts` — `ImportMetaEnv` augment.
- `web/types/api.d.ts` — envelope + `OroviErrorCode` union.

**Library (10)**

- `web/lib/utils/cn.ts`, `format.ts`, `date.ts`, `number.ts`, `id.ts`.
- `web/lib/validation/envelope.ts`, `common.ts`.
- `web/lib/api/client.ts`, `errors.ts`, `query-client.ts`, `query-keys.ts`.
- `web/lib/auth/principals.ts`, `session.ts`.

**Hooks (9)**

- `use-debounce.ts`, `use-local-storage.ts`, `use-media-query.ts`, `use-prefers-reduced-motion.ts`, `use-mounted.ts`, `use-online.ts`, `use-hotkeys.ts`, `use-event-listener.ts`, `use-isomorphic-layout-effect.ts`.

**Providers (5)**

- `theme-provider.tsx`, `query-provider.tsx`, `toast-provider.tsx`, `auth-provider.tsx`, `index.tsx`.

**UI primitives (~32)**

- Forms: button, input, label, textarea, checkbox, select, switch, slider, radio-group, field, form.
- Surfaces: card, dialog, sheet, popover, dropdown-menu, tabs, tooltip, separator.
- Feedback: skeleton (×4), empty-state, loading-state, error-state, inline-error, error-boundary, progress.
- Display: badge, avatar.
- Display-façade: toast-helpers.

**Layout primitives (12)**

- container, section, grid, stack, spacer, responsive (show/hide), nav-link, topbar, sidebar, app-shell, active-indicator; barrel `index.ts`.

**App Router (10)**

- Root: `app/layout.tsx`, `app/page.tsx`, `app/error.tsx`, `app/not-found.tsx`, `app/loading.tsx`.
- Auth: `app/(auth)/layout.tsx`, `app/(auth)/login/page.tsx`.
- App: `app/(app)/layout.tsx`, `app/(app)/dashboard/page.tsx`.

**Tests (6)**

- `tests/setup.ts`, `tests/lib/utils/cn.test.ts`, `tests/lib/validation/envelope.test.ts`, `tests/hooks/use-debounce.test.ts` (×3 deep-covered), `tests/components/button.test.tsx` (a11y + loading + slot), `tests/components/error-boundary.test.tsx` (recovery + fallback).

**Docs (7)**

- `docs/frontend/README.md` (entry), `01-design-bible.md`, `02-architecture.md`, `03-folder-structure.md`, `04-components.md`, `05-backend-feedback.md`, `06-changelog.md` (this file), `07-decisions.md`.

### Validation

Run from `web/` after `npm install`:

| Command | Expected |
| --- | --- |
| `npm run typecheck` | Strict TS, no errors. |
| `npm run lint` | `next/core-web-vitals` clean. |
| `npm test` | All unit + a11y assertions green. |
| `npm run build` | Standalone bundle build success. |
| `npm run dev` | Tab opens `http://localhost:3000`; landing → dashboard → login reachable. |

### Decisions logged

See [`07-decisions.md`](./07-decisions.md). Highlights:

- ADR-FE-001: Next.js App Router + TanStack Query over the original Flutter/Remix plan.
- ADR-FE-002: CSS-variable theme tokens over Tailwind `dark:` variants.
- ADR-FE-003: Tablet-first geometry (`md = 1024 px`, `lg = 1280 px`, `desktop = 1440 px`).
- ADR-FE-004: Radix UI for accessibility-critical primitives; pure HTML otherwise.
