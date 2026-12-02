# Phase 7.2 — Statistics Deep Dive, Trend Analysis & Personal Insights Experience

## Scope

Transform the Statistics & Insights workspace from a simple metrics grid into a
decision-making surface. Phase 7.1 shipped counts and basic charts; Phase 7.2
adds trend analysis, historical comparisons, drill-down pages, backend-shaped
insight cards, and a chronological activity timeline.

The backend does not yet expose analytics endpoints, so this phase ships typed
frontend contracts, client-side presentation helpers, and documented backend
feedback for the missing capabilities. No complex analytics are computed in the
frontend.

## New features

- **Trend analysis**:
  - `web/app/(app)/statistics/components/trend-line-chart.tsx` — Recharts line
    chart for metric trends over time.
  - `web/app/(app)/statistics/components/trend-badge.tsx` — compact direction +
    change-percent badge.
  - `web/hooks/use-statistics.ts` — `useStatisticsTrends(range)` derives domain
    trends from the overview and surfaces `MetricTrend` data.

- **Historical comparison**:
  - `web/app/(app)/statistics/components/comparison-chart.tsx` — side-by-side
    bar chart comparing current and previous periods.
  - `web/lib/utils/statistics.ts` — `derivePeriodComparison` and `comparisonLabel`
    helpers.

- **Insights**:
  - `web/app/(app)/statistics/components/insight-card.tsx` — displays a single
    backend-shaped `Insight`.
  - `web/hooks/use-statistics.ts` — `useStatisticsInsights(range)` derives
    rule-based placeholder insights from the overview.
  - `web/lib/utils/statistics.ts` — `deriveInsights` keeps insight generation
    decoupled from components.

- **Activity timeline**:
  - `web/app/(app)/statistics/components/activity-timeline.tsx` — vertical timeline
    of domain events.
  - `web/hooks/use-statistics.ts` — `useStatisticsTimeline(range, limit)` merges
    events from the existing list endpoints and filters to the selected range.

- **Drill-down pages**:
  - `web/app/(app)/statistics/[domain]/page.tsx` — dynamic route for
    `tasks`, `journal`, `reading`, `ai`.
  - `web/app/(app)/statistics/[domain]/components/statistics-detail-client.tsx`
    — detail page with trend, comparison, insights, and recent activity.

- **Reports (frontend placeholder)**:
  - `web/app/(app)/statistics/components/statistics-reports.tsx` — weekly,
    monthly, and yearly report cards. Real report generation must move to the
    backend; the frontend currently shows current-period placeholders.

- **Overview updates**:
  - `web/app/(app)/statistics/components/statistics-client.tsx` now includes a
    Trends section with drill-down links, a live Insights feed, and the
    placeholder Reports panel.

- **API contracts**:
  - `web/lib/api/statistics.ts` extended with `MetricTrend`,
    `PeriodComparison`, `Insight`, and `TimelineItem` Zod schemas and types.

## Refactoring

- `web/hooks/use-statistics.ts` now centralizes aggregation in a single
  `buildStatisticsOverview` helper. New hooks (`useStatisticsTrends`,
  `useStatisticsInsights`, `useStatisticsDetail`) derive from the cached
  overview instead of re-fetching the same endpoints, removing duplicate
  network and CPU work.
- `web/lib/utils/statistics.ts` grew from a single `rangeToLimit` helper into a
  small statistics-derivation toolkit, keeping presentation logic out of
  components and hooks.

## Tests

- `web/tests/app/statistics/components/insight-card.test.tsx`
- `web/tests/app/statistics/components/trend-badge.test.tsx`
- `web/tests/app/statistics/components/activity-timeline.test.tsx`
- `web/tests/lib/utils/statistics.test.ts` — extended with `rangeToDays`,
  `formatChangePercent`, `derivePeriodComparison`, `deriveTrendPoints`,
  `deriveRollingAverage`, `deriveInsights`, and `comparisonLabel` coverage.

## Backend feedback added

| ID | Feedback |
| --- | --- |
| B-48 | Unified period comparison endpoint (`/api/v1/statistics/compare`) |
| B-49 | Generated insights endpoint (`/api/v1/statistics/insights`) |
| B-50 | Unified activity timeline endpoint (`/api/v1/statistics/timeline`) |
| B-51 | Reports endpoint for weekly/monthly/yearly summaries |

See `docs/frontend/05-backend-feedback.md` for full details.

## Documentation updates

- `docs/frontend/05-backend-feedback.md` — added B-48..B-51.
- `docs/frontend/06-changelog.md` — this entry.
- `docs/frontend/README.md` — linked the new Phase 7.2 report.
- `docs/frontend/25-phase-7.2-report.md` — this report.

## Known limitations / risks

- `useStatisticsTimeline` fetches the same list endpoints independently of
  `useStatisticsOverview` because the backend does not yet expose a unified
  activity stream (B-50). This can result in duplicate requests on `/statistics`
  and `/statistics/[domain]`. The timeline hook is intentionally separate so
  it can be swapped for a single backend call without changing components.

## Validation status

Static checks passed: no `TODO/FIXME/HACK/XXX`, no stray `console.*`, no
`React.FC`, no direct `sonner` imports. `node`/`npm` are not installed in this
environment; `npm run typecheck`, `npm run lint`, and `npm test` should be run
from `web/` after `npm install`. The new code follows the existing TypeScript,
Tailwind, and TanStack Query patterns.
