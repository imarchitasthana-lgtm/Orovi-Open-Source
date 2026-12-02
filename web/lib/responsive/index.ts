/**
 * Orovi — `web/lib/responsive` public surface.
 *
 * Importing from this barrel keeps responsive state, types, hooks,
 * and deriver functions under one import root:
 *
 *   import {
 *     deriveSyncBadge,
 *     useDeviceProfile,
 *     usePreferredInputMode,
 *     type DeviceSnapshot,
 *   } from "@/lib/responsive";
 */

export * from "./types";
export * from "./devices";
export * from "./capture";
export * from "./sync";
export * from "./layout-config";
export * from "./drain";

/* `capabilities` exports `__testables` too — alias it to avoid the
   star-export collision with `devices`. */
export {
  CAPABILITY_SSR_FALLBACK,
  capabilityLabel,
  deriveCapabilityProfile,
  deriveCapabilitySnapshot,
  __testables as capabilitiesTestables,
} from "./capabilities";
export { deriveCapabilityPack } from "./derivers/derive-adaptive-shell";
export {
  __testables as adaptiveShellTestables,
} from "./derivers/derive-adaptive-shell";

/* --------------------------------------------------------------------- *
 * Hook re-exports
 *
 * The responsive layer is the design-system source of truth for
 * "every component consumes these hooks through one barrel".
 * Pre-existing components (mobile-bottom-nav, tablet-ai-panel,
 * touch-target, action-sheet, swipe-action-row, etc.) import
 * `useDeviceProfile` from `@/lib/responsive`; the re-export was
 * dropped when types.ts was re-shaped, restoring it here so the
 * convention stays intact for new components AND legacy importers.
 * --------------------------------------------------------------------- */
export {
  useDeviceProfile,
  useOrientation,
  useTouchCapability,
  usePreferredInputMode,
  useSafeAreaInsets,
  useContainerQuery,
} from "@/hooks";
export type { SafeAreaInsets, ContainerBreakpoint } from "@/hooks";

// Fixtures are intentionally NOT re-exported here — they are test
// surface only. Tests import directly from "@/lib/responsive/fixtures"
// so the production bundle never pulls the seed strings.
