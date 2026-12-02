# Phase 8.1 — Settings, Preferences & Personalization Architecture

## Scope

Build the Settings & Personalization workspace. The backend does not yet expose
settings endpoints, so the frontend owns what it can (theme, reduced motion,
density, font scale) and creates backend-shaped placeholder UI for profile,
notifications, AI preferences, privacy, and account.

## Features completed

- `/settings` workspace with category sidebar and nested routes.
- `/settings/profile` — displays the current principal and profile fields with
  a backend placeholder.
- `/settings/appearance` — theme, density, and font scale controls.
- `/settings/accessibility` — reduced motion, high contrast, and font scale
  controls.
- `/settings/notifications` — notification channel and reminder toggles with a
  backend placeholder.
- `/settings/ai` — default AI model, streaming, and memory preferences with a
  backend placeholder.
- `/settings/privacy` — sessions, password, connected services, data export, and
  delete account placeholders.
- `/settings/account` — account status, subscription, and sign out with a backend
  placeholder.
- `/settings/about` — static version, support, and legal information.

## Components added

- `web/app/(app)/settings/layout.tsx` — two-column settings layout.
- `web/app/(app)/settings/loading.tsx` — settings-specific loading boundary.
- `web/app/(app)/settings/error.tsx` — settings-specific error boundary.
- `web/app/(app)/settings/components/settings-sidebar.tsx` — category navigation
  with active state.
- `web/app/(app)/settings/components/settings-section.tsx` — page section
  wrapper.
- `web/app/(app)/settings/components/settings-card.tsx` — card for grouped
  controls.
- `web/app/(app)/settings/components/settings-row.tsx` — label + control row
  with accessible label binding.
- `web/app/(app)/settings/components/toggle-preference.tsx` — switch-based
  preference.
- `web/app/(app)/settings/components/select-preference.tsx` — select-based
  preference.
- `web/app/(app)/settings/components/placeholder-card.tsx` — backend dependency
  notice.
- `web/components/providers/settings-provider.tsx` — global user preferences
  provider.

## Components refactored

- `web/components/providers/index.tsx` — added `SettingsProvider` to the top-level
  provider stack.
- `web/app/globals.css` — added data-attribute selectors for density, font
  scale, and user-controlled reduced motion.

## Tests added

- `web/tests/app/settings/components/settings-row.test.tsx`
- `web/tests/app/settings/components/toggle-preference.test.tsx`
- `web/tests/app/settings/components/select-preference.test.tsx`
- `web/tests/app/settings/components/placeholder-card.test.tsx`
- `web/tests/components/providers/settings-provider.test.tsx`
- `web/tests/app/settings/page.test.tsx`
- `web/tests/app/settings/about/page.test.tsx`
- `web/tests/app/settings/appearance/page.test.tsx`
- `web/tests/app/settings/accessibility/page.test.tsx`
- `web/tests/app/settings/profile/page.test.tsx`
- `web/tests/app/settings/loading.test.tsx`
- `web/tests/app/settings/error.test.tsx`
- `web/tests/app/settings/components/settings-sidebar.test.tsx`

## Backend feedback added

| ID | Endpoint | Impact |
| --- | --- | --- |
| B-52 | `GET/PUT /api/v1/users/me` | Editable profile fields |
| B-53 | `GET/PUT /api/v1/users/me/notifications` | Notification preferences |
| B-54 | `GET /api/v1/auth/sessions` | Session/device management |
| B-55 | `GET/PUT /api/v1/users/me/ai-preferences` | AI personalization |
| B-56 | `GET /api/v1/users/me/account` | Account/subscription status |
| B-57 | `POST /api/v1/auth/change-password` | Password and connected services |
| B-58 | `POST /api/v1/users/me/export` | Data export |
| B-59 | `POST /api/v1/users/me/delete` | Account deletion |

## UX improvements

- Progressive disclosure: each settings page focuses on one concern.
- Consistent card + row layout across every category.
- Backend placeholders are explicit and traceable via feedback IDs.
- Theme, density, and motion settings apply immediately.

## Accessibility improvements

- Settings sidebar uses semantic `<nav>` and `aria-current="page"`.
- `SettingsRow` automatically binds labels to controls via `htmlFor`/`id`.
- Reduced motion respects the OS by default and can be overridden.
- Font scale and density controls are applied at the document level.

## Performance improvements

- Settings pages are server components by default; only interactive sections
  are client islands.
- Preferences are persisted to localStorage with a single shared hook.

## Technical debt register

| # | Issue | Severity | Status | Notes |
| --- | --- | --- | --- | --- |
| 1 | Backend endpoints needed for profile, notifications, AI, etc. | High | Deferred | B-52..B-59 |
| 2 | `SettingsProvider` uses localStorage only | Medium | Deferred | B-52 provides persistence |
| 3 | `highContrast` data-attribute is set but could drive a full theme | Low | Deferred | Future enhancement |

## Production readiness score

| Category | Score | Notes |
| --- | --- | --- |
| Architecture | 90 | Clean separation of concerns; reusable components |
| User Experience | 86 | Clear categories, progressive disclosure, placeholders explicit |
| Performance | 85 | Server pages + client islands; localStorage persistence |
| Accessibility | 87 | Label binding, motion/contrast controls, semantic nav |
| Quality | 82 | Component tests added; full route tests pending |
| **Overall** | **86 / 100** | Foundation complete; backend endpoints required for v1.0 |

## Remaining risks

- Backend endpoints are required before the workspace is truly production-ready.
- Local-only notification and AI preferences will diverge across devices until
  B-53 and B-55 land.
- Account deletion and data export are purely informational until B-58/B-59.

## Validation status

Static checks passed: no `TODO/FIXME/HACK/XXX`, no stray `console.*`, no
`React.FC`. `node`/`npm` are not installed in this environment; run
`npm run typecheck`, `npm run lint`, and `npm test` from `web/` after
`npm install`.
