/**
 * Orovi — analytics intelligence components barrel.
 *
 * Re-exports every composite the `/analytics`, `/analytics/report`,
 * and `/analytics/settings` routes consume. Feature code imports
 * from `@/components/analytics`, never from individual files.
 */

export type { AnalyticsEmptyProps } from "./analytics-empty";
export { AnalyticsEmpty } from "./analytics-empty";
export type { AnalyticsReportHeaderProps } from "./analytics-report-header";
export { AnalyticsReportHeader } from "./analytics-report-header";
export type { AnalyticsShellProps } from "./analytics-shell";
export { AnalyticsShell } from "./analytics-shell";
export type { AnalyticsSettingsCardProps } from "./analytics-settings-card";
export { AnalyticsSettingsCard } from "./analytics-settings-card";
export type { FocusProgressBarProps } from "./focus-progress-bar";
export { FocusProgressBar } from "./focus-progress-bar";
export type { GrowthInsightCardProps } from "./growth-insight-card";
export { GrowthInsightCard } from "./growth-insight-card";
export type { GrowthInsightStripProps } from "./growth-insight-strip";
export { GrowthInsightStrip } from "./growth-insight-strip";
export type { MomentumSparklineRowProps } from "./momentum-sparkline-row";
export { MomentumSparklineRow } from "./momentum-sparkline-row";
export type { PersonalScoreCardProps } from "./personal-score-card";
export { PersonalScoreCard } from "./personal-score-card";
export type { WeeklyReportCardProps } from "./weekly-report-card";
export { WeeklyReportCard } from "./weekly-report-card";
