/**
 * Orovi — Trust Center UI components barrel.
 *
 * Re-exports every surface composite in canonical order:
 *   HUB → DATA → AI → MEMORY → CONNECTED → SECURITY → EXPORT → DANGER
 */

export { PrivacyHero } from "./privacy-hero";
export { PrivacyHome } from "./privacy-home";
export { PrivacyEmptyState } from "./privacy-empty-state";

export { DataOverviewCard } from "./data-overview-card";
export { StorageRow } from "./storage-row";

export { AIPermissionCard } from "./ai-permission-card";
export { PermissionToggle } from "./permission-toggle";

export { MemoryTransparencyCard } from "./memory-transparency-card";
export { MemoryRow } from "./memory-row";

export { ConnectedAppCard } from "./connected-app-card";
export { SecurityCard } from "./security-card";
export { SecurityEventRow } from "./security-event-row";
export { SessionCard } from "./session-card";

export { ExportCard } from "./export-card";
export { DeletionCard } from "./deletion-card";

// Re-export the local compound Card shim so consumers don't have
// to import from "./_card" (which leads with an underscore).
export { default as TrustCard } from "./_card";
