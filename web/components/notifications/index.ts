/**
 * Orovi — universal proactive-notification UI barrel.
 *
 * Single import path for every composite the inbox shell + bell
 * + settings pages consume. The existing `NotificationCenter`
 * shell under `web/components/ui/notification-center.tsx` keeps
 * owning the global popover + native state; this barrel owns the
 * intelligence-layered cards that decorate it.
 */

export { DailyBriefingCard } from "./daily-briefing-card";
export { EveningReviewCard } from "./evening-review-card";
export { InboxShell } from "./inbox-shell";
export { NotificationBell } from "./notification-bell";
export { NotificationCard } from "./notification-card";
export { NotificationSettingsCard } from "./notification-settings-card";
export { ProactiveInsightCard } from "./proactive-insight-card";
export { QuietWorkList, QuietWorkToggleClient } from "./quiet-work-list";
