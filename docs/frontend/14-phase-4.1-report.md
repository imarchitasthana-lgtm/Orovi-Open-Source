# Phase 4.1 — Journal Workspace: Architecture, Notebook Experience & Foundation

## Summary

The Journal Workspace is the heart of Orovi. This phase built the frontend notebook environment around the existing backend autosave, revision, search, calendar, and extraction APIs. The result is a calm, focused writing surface with fast navigation, debounced autosave, and accessible search.

## Features completed

- **Journal API layer** (`web/lib/api/journal.ts`)
  - `getJournalToday`, `getJournalEntry`, `saveJournal`, `searchJournal`, `getJournalCalendar`, `listJournalRecent`.
  - Zod-schematized DTOs: `JournalEntry`, `JournalSearchHit`, `JournalCalendar`.
- **TanStack Query hooks** (`web/hooks/use-journal.ts`)
  - `useJournalToday`, `useJournalEntry`, `useJournalSearch`, `useJournalCalendar`, `useJournalRecent`, `useSaveJournal`.
  - Consistent use of `queryKeys` factory; cache invalidation on save for today, detail, recent, and calendar.
- **Notebook layout** (`web/app/(app)/journal/layout.tsx`)
  - Sticky left sidebar on desktop (calendar + recent entries + navigation).
  - Main writing pane with `min-w-0` to avoid flex overflow.
- **Pages**
  - `/journal` → server redirect to `/journal/today`.
  - `/journal/today` — auto-created entry.
  - `/journal/[id]` — historical entry.
  - `/journal/recent` — full recent-entries list.
  - `/journal/search` — full-text search results.
- **Components**
  - `JournalWritingSurface` — debounced autosave, word count, reading time, save-status indicators.
  - `JournalCalendar` — month grid with entry links and active highlight.
  - `JournalRecentList` — sidebar recent entries.
  - `JournalSidebar` — composite notebook sidebar with nav, search, calendar, recents.
  - `JournalSearch` — search input + ranked hit list with `<<token>>` highlighting.

## UX review

- **Calm writing surface**: large borderless textarea, generous line height, minimal chrome.
- **Clear save feedback**: saving spinner, saved checkmark, conflict alert, offline notice, and error state.
- **Navigation**: today link, search, calendar, and recent entries keep the user oriented.
- **Search**: deep-linkable via `?q=`, highlights matched tokens, shows score.
- **Empty states**: first-time journal and no-results surfaces encourage writing rather than showing generic placeholders.

## Performance review

- Debounced autosave (800 ms) coalesces keystrokes and avoids hammering the hub.
- `useSaveJournal` updates the today/detail caches immediately and invalidates recent/calendar after the fact.
- Calendar and recent lists use `staleTime: 60s` / `30s` to avoid refetching while the user moves between entries.
- Writing surface avoids unnecessary re-renders of the rest of the layout; state is local to the textarea.

## Accessibility review

- `aria-label` on the writing textarea.
- `aria-current="page"` for active calendar day and recent entry.
- Save-status indicators use `aria-live="polite"` / `assertive` appropriately.
- Sidebar navigation is a semantic `<nav>`.
- Search input is a reusable `<SearchInput>` with clear button and keyboard support.
- Color contrast and touch targets follow the Design Bible.

## Components refactored / created

- Created `web/components/ui/widget-error.tsx` (moved from dashboard in Phase 3.1, reused here implicitly).
- Created `web/app/(app)/journal/components/journal-writing-surface.tsx`.
- Created `web/app/(app)/journal/components/journal-calendar.tsx`.
- Created `web/app/(app)/journal/components/journal-recent-list.tsx`.
- Created `web/app/(app)/journal/components/journal-sidebar.tsx`.
- Created `web/app/(app)/journal/components/journal-search.tsx`.
- Updated `web/hooks/use-journal.ts` to use `queryKeys` factory consistently.

## Bugs fixed

- `JournalSidebar` search input no longer navigates on every keystroke; it submits on Enter, preventing accidental route changes while typing.
- Removed unused imports from `journal-search.tsx`.
- Removed dead `CalendarIcon` import from `journal-sidebar.tsx`.
- Removed unused `content` and `isPending` props from `JournalHeader`.
- Replaced `window.location.reload()` conflict recovery with query-cache invalidation.
- Added UUID filtering for `activeEntryId` so the calendar/recent highlight only applies on real entry routes.
- Extracted `countWords` / `readingTimeMinutes` into `web/lib/utils/text.ts` and reused them across the workspace.

## Tests added

- `web/tests/app/journal/components/journal-writing-surface.test.tsx`
- `web/tests/app/journal/components/journal-calendar.test.tsx`
- `web/tests/app/journal/components/journal-recent-list.test.tsx`
- `web/tests/app/journal/components/journal-search.test.tsx`

## Documentation updates

- `docs/frontend/04-components.md` — added Journal Workspace component section.
- `docs/frontend/05-backend-feedback.md` — added B-18..B-21.
- `docs/frontend/06-changelog.md` — Phase 4.1 entry.
- `docs/frontend/README.md` — linked to this report.
- `docs/frontend/14-phase-4.1-report.md` — this file.

## Backend recommendations

| ID | Recommendation | Priority |
|---|---|---|
| B-18 | Add stable `word_count` to `JournalEntryOut` | Blocker |
| B-19 | Add cursor pagination to `/journal/recent` | High |
| B-20 | Validate `year`/`month` on `/journal/calendar` | Medium |
| B-21 | Return structured snippet tokens alongside raw string | Medium |

## Remaining risks

- Node/npm are not installed in this environment, so `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` could not be executed. Run them from `web/` after `npm install`.
- `word_count` is computed client-side today; once B-18 lands, the client-side helper should be removed and the backend value used.
- Search result highlighting depends on the literal `<<...>>` delimiter; B-21 removes this fragility.
- Calendar navigation does not yet prefetch adjacent months.

## Readiness for Phase 4.2

Phase 4.1 is functionally complete. After running the standard validation commands and triaging any issues they surface, the Journal Workspace is ready for Phase 4.2 (refinement, advanced editor features, and stress testing).
