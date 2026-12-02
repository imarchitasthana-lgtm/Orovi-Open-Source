/**
 * Re-export the closed-set constants that callers frequently need
 * alongside the components. Keeps the barrel short and the import
 * path single-source.
 */

export {
  DEVICE_SURFACE_PROFILES,
  DEVICE_SURFACE_LABEL,
  CAPABILITY_PROFILES,
  CAPABILITY_PROFILE_LABEL,
  ADAPTIVE_SHELL_SHAPES,
  ADAPTIVE_SHELL_LABEL,
  PANE_KINDS,
} from "@/lib/responsive";

/**
 * Convenience set — useful for tests that want to assert against
 * the full list of expected surfaces without re-importing the lib.
 */
export const DERIVED_FOR_DOCS = {
  surfaces: 7,
  capabilities: 4,
  shells: 6,
  panes: 6,
} as const;
