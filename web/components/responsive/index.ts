/**
 * Orovi — `web/components/responsive` public surface.
 *
 * Components for the mobile / tablet fabric. Desktop chrome is
 * rendered by `components/layout/app-shell.tsx` instead.
 *
 * Round 13 (Responsive Adaptation) added the primitives and
 * dispatchers; this barrel re-exports everything so consumers
 * import from a single path:
 *
 *   import { ResponsiveCard, NavigationByDevice, useDeviceProfile }
 *     from "@/components/responsive";
 */

/* -- Original touch / capture / sync chrome -- */
export { TouchTarget } from "./touch-target";
export { SyncStatusBadge } from "./sync-status-badge";
export { OfflineBanner } from "./offline-banner";
export { GestureHint } from "./gesture-hint";
export { SwipeActionRow } from "./swipe-action-row";
export { ActionSheet } from "./action-sheet";
export { MobileBottomNav } from "./mobile-bottom-nav";
export { TabletAIPanel } from "./tablet-ai-panel";
export { CaptureComposer } from "./capture-composer";

/* -- Round 13: responsive primitives -- */
export { AdaptiveGrid, ProfileGrid } from "./adaptive-grid";
export { CascadingStack } from "./cascading-stack";
export { ResponsiveCard } from "./responsive-card";
export { ResponsiveTable } from "./responsive-table";
export type { ResponsiveTableColumn } from "./responsive-table";
export { DeviceSwitch, deriveDeviceSwitchSlot } from "./device-switch";
export type { DeviceSwitchSlots } from "./device-switch";
export { InlineCluster } from "./inline-cluster";

/* -- Round 13: dispatchers -- */
export { DashboardByDevice } from "./dashboard-by-device";
export { NavigationByDevice } from "./navigation-by-device";
export type { SidebarItem, NavigationByDeviceSlots } from "./navigation-by-device";
export { ChatByDevice } from "./chat-by-device";
export type { ChatPanelProjection, ChatByDeviceProps } from "./chat-by-device";

/* -- Convenience re-exports for the closed-set contract -- */
export {
  DEVICE_SURFACE_PROFILES,
  DEVICE_SURFACE_LABEL,
  CAPABILITY_PROFILES,
  ADAPTIVE_SHELL_SHAPES,
  PANE_KINDS,
  DERIVED_FOR_DOCS,
} from "./_closed-set-exports";
