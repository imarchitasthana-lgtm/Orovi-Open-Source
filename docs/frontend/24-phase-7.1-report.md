# Phase 7.1 — Statistics & Insights (Personal Analytics Dashboard Foundation)

## Scope

Build the Statistics & Insights workspace, Mission Control's analytical center.
The backend does not yet expose dedicated analytics endpoints, so this phase
ships a typed frontend contract, a client-side aggregation layer, reusable
chart and metric components, and documented backend feedback for the missing
capabilities. The workspace is designed for insight, not decoration: every
visualization answers a useful question and encourages action.

## New features

- **Statistics API layer**:
  - `web/lib/api/statistics.ts` — Zod-schematized `StatisticsOverview`,
    `TaskStatistics`, `JournalStatistics`, `ReadingStatistics`, `AiStatistics`,
    `ProductivityStatistics`, `TimeRange`, and `TrendDirection` types.
  - `web/hooks/use-statistics.ts` — `useStatisticsOverview(range)` TanStack
    Query hook that derives simple metrics from existing list endpoints
    (`listTasks`, `listJournalRecent`, `listBooks`, `listConversations`).
  - `web/lib/api/query-keys.ts` — added `statistics` query-key factory.

- **Statistics workspace**:
  - `web/app/(app)/statistics/page.tsx` — route page.
  - `web/app/(app)/statistics/components/statistics-client.tsx` — main
    dashboard layout with metric cards, charts, and insights.
  - `web/app/(app)/statistics/components/statistics-time-range.tsx` —
    accessible time-range selector (Today, This Week, This Month, This Year,
    All Time).
  - `web/app/(app)/statistics/components/productivity-insight.tsx` —
    top-level productivity score card with trend indicator.
  - `web/app/(app)/statistics/components/task-status-chart.tsx` — Recharts
    donut chart for task status distribution.
  - `web/app/(app)/statistics/components/activity-bar-chart.tsx` — Recharts
    bar chart comparing activity across domains.
  - `web/app/(app)/statistics/components/reading-progress-chart.tsx` —
    horizontal bar chart for reading progress.

- **Navigation**:
  - `web/config/navigation.ts` — added "Insights" to the primary navigation.

- **Charts**:
  - `recharts` added as a project dependency in `web/package.json`.
  - Chart wrappers are feature-local and use design-system tokens for colors,
    borders, and radii.

## Refactoring

- Reused existing `StatCard`, `PageHeader`, `Grid`, `Stack`, `Container`,
  `Section`, `EmptyState`, `PageLoading`, and `ApiErrorState` primitives; no
  new design-system primitives were introduced for the charts.
- Chart components disable Recharts' default animations (`isAnimationActive={false}`)
  to honor the design bible's motion budget and `prefers-reduced-motion`
  expectations.

## Tests

- `web/tests/lib/api/statistics.test.ts` — schema validation for the statistics
  contract.
- `web/tests/hooks/use-statistics.test.tsx` — mocked API aggregation tests.
- `web/tests/app/statistics/statistics-time-range.test.tsx` — accessibility
  and selection behavior for the time-range selector.
- `web/tests/lib/utils/statistics.test.ts` — `rangeToLimit` and
  `generateSummary` unit tests.

## Backend feedback added

| ID | Feedback |
| --- | --- |
| B-43 | Statistics & Insights API is not defined (blocker) |
| B-44 | Journal entries should expose a stable `word_count` |
| B-45 | Task statistics endpoint for dashboard summaries |
| B-46 | Reading statistics endpoint for dashboard summaries |
| B-47 | Statistics activity time-series endpoint for charts |

See `docs/frontend/05-backend-feedback.md` for full details.

## Documentation updates

- `docs/frontend/05-backend-feedback.md` — added B-43..B-46.
- `docs/frontend/06-changelog.md` — this entry.
- `docs/frontend/README.md` — linked the new Phase 7.1 report.
- `docs/frontend/24-phase-7.1-report.md` — this report.

## Post-review fixes

- Removed the unused `MetricCard` import from `statistics-client.tsx`.
- Guarded the "Want to Read" chart value with `Math.max(0, …)` so status counts
  can never render negative bars.
- Replaced the non-semantic `aria-label` on the productivity score with a
  visible value (`aria-hidden`) plus an `sr-only` description for screen readers.
- Corrected the word-count expectation in `use-statistics.test.tsx`.

## Validation status

Static checks passed: no `TODO/FIXME/HACK/XXX`, no stray `console.*`, no
`React.FC`, no direct `sonner` imports. `node`/`npm` are not installed in this
environment; `npm run typecheck`, `npm run lint`, and `npm test` should be run
from `web/` after `npm install`. The new code follows the existing TypeScript,
Tailwind, and TanStack Query patterns.
