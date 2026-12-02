# Phase 4.3 — Journal Intelligence, Search, Calendar, History & Knowledge Navigation

## Summary

This phase transformed the Journal from a standalone notebook into the beginning
of a personal knowledge system. It hardens the existing search and calendar
experiences, adds entry-level navigation, introduces a revision history browser
(UI-only until the backend endpoint lands), and prepares the interface for
AI-derived insights without inventing backend functionality.

## Features completed

- **Journal Search enhancements**
  - Recent searches persisted to `localStorage` and shown as clickable chips.
  - Tag filters derived from result hits refine the current query.
  - Empty, loading, and error states reuse existing primitives.

- **Calendar page**
  - New `/journal/calendar` full-page view with a larger month grid.
  - "Today" shortcut returns the user to the current month and today's entry.

- **Entry navigation**
  - Previous / Next buttons on `/journal/today` and `/journal/[id]`.
  - Chronological ordering from the recent-entries list.

- **Revision history browser**
  - `JournalHistory` sheet shows the current revision and timestamp.
  - Clearly documents the need for a backend revision-history endpoint.

- **Knowledge / insights placeholders**
  - `JournalInsights` sheet with future-ready sections: AI Summary, Related
    Entries, Backlinks, Extracted Memories.
  - Uses the entry's `extraction_status` to surface the backend state.

- **Sidebar navigation**
  - Added Calendar and Recent links alongside Today and Search.

## Components refactored / created

- Updated `web/app/(app)/journal/components/journal-search.tsx`.
- Updated `web/app/(app)/journal/components/journal-calendar.tsx` with `variant` and `showToday` props.
- Created `web/app/(app)/journal/calendar/page.tsx`.
- Created `web/app/(app)/journal/components/journal-entry-nav.tsx`.
- Created `web/app/(app)/journal/components/journal-history.tsx`.
- Created `web/app/(app)/journal/components/journal-insights.tsx`.
- Updated `web/app/(app)/journal/components/journal-sidebar.tsx`.
- Updated `web/app/(app)/journal/components/journal-writing-surface.tsx` to add History and Insights triggers.
- Updated `web/app/(app)/journal/today/page.tsx` and `[id]/page.tsx` to include entry navigation.
- Updated `web/hooks/use-journal.ts` and `web/lib/api/query-keys.ts` to support search tags.

## UX improvements

- Search now remembers recent queries and offers one-click re-search.
- Tag filters make it easier to narrow search results without typing.
- A dedicated calendar page gives the month grid room to breathe.
- Entry navigation reduces the friction of moving between consecutive days.
- Revision history is discoverable from the writing surface header.
- Knowledge placeholders set user expectations while the backend endpoints are
  still in development.

## Accessibility review

- Sheet-based panels (History, Insights) use Radix focus traps and return focus
  to their triggers on close.
- Entry navigation disables buttons rather than hiding them when there is no
  adjacent entry.
- Search recent-searches and tag filters are keyboard-accessible buttons.
- Calendar page uses the same semantic grid and `aria-current` conventions as
  the sidebar calendar.

## Performance review

- Search tag filters are computed with a single `Set` over result hits.
- Entry navigation reuses the existing recent-entries query; no extra endpoints
  are needed for the happy path.
- The insights panel renders static placeholders until real data is available.
- Recent searches are stored in `localStorage` only after a successful result,
  avoiding writes on every keystroke.

## Tests added

- `web/tests/app/journal/components/journal-search.test.tsx` (updated)
- `web/tests/app/journal/components/journal-entry-nav.test.tsx`
- `web/tests/app/journal/components/journal-history.test.tsx`
- `web/tests/app/journal/components/journal-insights.test.tsx`

## Documentation updates

- `docs/frontend/04-components.md` — documented `JournalCalendar` large variant,
  `JournalEntryNav`, `JournalHistory`, and `JournalInsights`.
- `docs/frontend/05-backend-feedback.md` — added B-23..B-26.
- `docs/frontend/06-changelog.md` — Phase 4.3 entry.
- `docs/frontend/README.md` — linked to this report.
- `docs/frontend/16-phase-4.3-report.md` — this file.

## Backend recommendations

| ID | Recommendation | Priority |
|---|---|---|
| B-23 | Add `GET /api/v1/journal/{id}/revisions` for revision history | Blocker |
| B-24 | Add `GET /api/v1/journal/{id}/neighbors` for reliable prev/next | High |
| B-25 | Add `GET /api/v1/journal/{id}/insights` for AI summary / related / backlinks / memories | High |
| B-26 | Add `GET /api/v1/journal/tags` for search tag facets | Medium |

## Validation

- Static validation passed: no `TODO/FIXME/HACK/XXX`, no stray `console.*`,
  no `React.FC`, no direct `sonner` imports.
- `node`/`npm` are not installed in this environment, so `npm run typecheck`,
  `npm run lint`, `npm test`, and `npm run build` must still be run from
  `web/` after `npm install` to finish the certification.

## Remaining risks

- `node`/`npm` are not installed in this environment, so the standard web
  validation commands could not be executed here. Run them from `web/` after
  `npm install`.
- Entry navigation is a frontend approximation based on the recent-entries list;
  large journals will need B-24 for accurate, always-correct prev/next links.
- Revision history and AI insights are placeholders until the backend endpoints
  recommended above are implemented.

## Readiness for Phase 4.4

Phase 4.3 is functionally complete. After running the standard validation
commands and triaging any issues, the Journal is ready for Phase 4.4
(collaboration, export/print, or deeper AI-assisted knowledge features).
