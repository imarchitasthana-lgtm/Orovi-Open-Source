/**
 * Orovi — Trust Center public API.
 *
 * Single import path derivers, components, and tests use. UI
 * components live in `web/components/trust`; routes in
 * `web/app/(app)/privacy`.
 *
 * Design contract (see docs/trust/trust-center-redesign.md):
 *   - 8 closed-set data categories
 *   - 3-ring permission model (read_only / write_safe / destructive)
 *   - 5 empty-state variants with deterministic picker
 *   - 24h minimum cooldown for destructive operations
 *   - No raw bytes anywhere — always "about X" labels
 *   - Destructive paths require confirmation phrase + undo window
 */

export * from "./types";
export * from "./constants";
export * from "./fixtures";

/* Derivers. */
export { deriveTrustEmptyState, trustEmptyStateFor } from "./derive-empty-state";
export { __testables as emptyStateTestables } from "./derive-empty-state";

export { deriveDataOverview } from "./derive-data-overview";
export { __testables as dataOverviewTestables } from "./derive-data-overview";

export { deriveAIPermissionsView } from "./derive-ai-permissions";
export { __testables as aiPermissionsTestables } from "./derive-ai-permissions";

export { deriveMemoryTransparency } from "./derive-memory-transparency";
export { __testables as memoryTransparencyTestables } from "./derive-memory-transparency";

export { deriveStorageTransparency } from "./derive-storage-transparency";
export { __testables as storageTransparencyTestables } from "./derive-storage-transparency";

export { deriveSecurityView } from "./derive-security-summary";
export { __testables as securityTestables } from "./derive-security-summary";

export { deriveExportPlan, deriveExportHome } from "./derive-export-plan";
export { __testables as exportTestables } from "./derive-export-plan";

export { deriveDeletionPlan } from "./derive-deletion-plan";
export { __testables as deletionTestables } from "./derive-deletion-plan";

export { deriveTrustCenterHome } from "./derive-home";
export { __testables as homeTestables } from "./derive-home";

/* Empty-copy fallback for routes that import the copy table directly. */
export {
  TRUST_EMPTY_HYDRATION_PENDING,
  TRUST_EMPTY_FIRST_SIGNIN,
  TRUST_EMPTY_LOCKSTEP_VIEW,
  TRUST_EMPTY_MEMORY_FULL,
  TRUST_EMPTY_DANGER_ZONE_EXITED,
} from "./empty-copy";

/* Convenience — defaults that didn't fit `types` cleanly. */
export { defaultPermissionFor } from "./derive-ai-permissions";
