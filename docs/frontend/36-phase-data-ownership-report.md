# Phase Report — User-Owned Data Architecture

**Phase:** Data Ownership, Storage Transparency & User Control
**Date:** 2026-07-29
**Status:** Implemented, pending automated validation

## Goal

Reinforce the principle that users own their data. Provide a dedicated Data
Ownership Center that shows who owns each category of data, where it is stored,
why it exists, and how to export, delete, or move it when supported.

## What shipped

### Data Ownership Center

- **Route**: `/settings/data-ownership`
- **Page**: `web/app/(app)/settings/data-ownership/page.tsx`
- **Client**: `web/app/(app)/settings/data-ownership/data-ownership-client.tsx`

Features:
- Ownership manifesto card with four principles: owned by you, always portable,
  transparent by default, and removable.
- Per-category storage list with current location, supported locations,
  item count, and size.
- Location selector disabled when only one option is supported.
- Per-row **Export** and **Delete** actions.
- AI Memory ownership card linking to `/settings/trust`.
- Full account export and account deletion links to `/settings/trust`.

### Storage preferences API

- `web/lib/api/privacy.ts` extended with:
  - `StorageLocation` enum: `local`, `cloud`, `local_and_cloud`, `not_stored`, `device_only`.
  - `StorageCategory` schema and type.
  - `StoragePreferences` schema and type.
  - `getStoragePreferences()`
  - `updateStoragePreferences(input)`
  - `listStorageCategories()`
  - `exportCategory(categoryId, format)`
  - `deleteCategory(categoryId)`
  - `clearAllMemories()`

### Settings navigation

- `web/app/(app)/settings/components/settings-sidebar.tsx` now includes
  **Data Ownership** with a `HardDrive` icon.

### AI Memory ownership enhancements

- `web/app/(app)/settings/trust/components/memory-controls-section.tsx` adds
  **Export all memories** and **Clear all memories** actions.

### Legal drafts updated

- `docs/legal/privacy-policy.md`
- `docs/legal/terms-of-service.md`
- `docs/legal/ai-transparency-policy.md`
- `docs/legal/data-retention-policy.md`

All updates:
- Affirm user ownership of data.
- Document export, delete, and storage-choice controls.
- Clarify that AI memories are user data and can be exported/cleared.
- Remain marked **DRAFT — REQUIRES LEGAL REVIEW**.

### Backend feedback

New IDs added to `docs/frontend/05-backend-feedback.md`:

| ID | Feedback |
| --- | --- |
| B-113 | Storage preferences endpoint (`GET/PUT /api/v1/users/me/preferences/storage`) |
| B-114 | Data ownership summary endpoint (`GET /api/v1/users/me/data-ownership`) |
| B-115 | Per-category export endpoint |
| B-116 | Per-category deletion endpoint |

### Documentation updates

- `docs/frontend/06-changelog.md` — phase entry.
- `docs/frontend/01-design-bible.md` — added §14 Data Ownership UX.
- `docs/frontend/02-architecture.md` — added §17 Data Ownership Center.
- `docs/frontend/README.md` — linked this report.

## Validation

Manual static checks performed:

- No `TODO/FIXME/HACK/XXX` comments in new code.
- No `React.FC` usage.
- No `as any` casts.
- No stray `console.*` in production paths.

Automated validation still required (node/npm not installed in this
environment):

- `npm install`
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`

## Known limitations

- Storage location changes are mocked and reset on page reload.
- Per-category delete only clears the mock AI memory store; other categories
  are no-ops until backend endpoints land (B-116).
- Per-category export uses the existing export mock and does not produce
  real files until backend endpoints land (B-115).
- Size bytes are not yet reported by the backend.

## Production readiness

**Conditional pass** — implementation is complete and consistent with the
Trust & Privacy Center. Automated typecheck, lint, test, and build must pass
before declaring production ready. Legal documents remain drafts pending
attorney review.
