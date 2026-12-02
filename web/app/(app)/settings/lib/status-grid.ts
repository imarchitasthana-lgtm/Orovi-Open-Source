/**
 * Orovi — Settings home status grid.
 *
 * Pure derivations. The SettingsHomeClient passes inputs (online
 * state, model location, etc.) and receives 4 deterministic tiles.
 * SSR-safe because the inputs are explicit — no React hooks here.
 */

export type SettingsStatusKey = "ai_core" | "sync" | "storage" | "this_device";

export type StatusTone = "healthy" | "warning" | "info" | "attention";

export interface StatusTile {
  key: SettingsStatusKey;
  label: string;
  /** Headline value rendered large on the tile. */
  value: string;
  /** Supporting detail rendered small under the value. */
  detail: string;
  tone: StatusTone;
  href: string;
}

export interface StatusTileInputs {
  isOnline: boolean;
  isLocalModel: boolean;
  communicationLabel: string;
  planningLabel: string;
  notesCount: number;
  collectionsCount: number;
  lastSyncIso: string;
  deviceKind: "desktop" | "tablet" | "phone";
}

/** Canonical 4-tile composition. Order is intentional and stable. */
export function deriveStatusTiles(input: StatusTileInputs): readonly StatusTile[] {
  const lastSync = formatRelative(input.lastSyncIso);
  return [
    {
      key: "ai_core",
      label: "AI core",
      value: input.isLocalModel ? "Local configuration" : "Cloud configuration",
      detail: `${input.communicationLabel} tone · ${input.planningLabel} planning.`,
      tone: "info",
      href: "/settings/ai",
    },
    {
      key: "sync",
      label: "Sync",
      value: input.isOnline ? "Browser online" : "Offline",
      detail: input.isOnline
        ? `Last recorded sync ${lastSync}. Connection health is not verified.`
        : "Account saves need a connection. Keep unsaved edits open.",
      tone: input.isOnline ? "info" : "attention",
      href: "/settings/data-ownership",
    },
    {
      key: "storage",
      label: "Storage",
      value: "Not verified",
      detail: `${input.notesCount} notes · ${input.collectionsCount} collections · last saved ${lastSync}.`,
      tone: "info",
      href: "/settings/data-ownership",
    },
    {
      key: "this_device",
      label: "This device",
      value:
        input.deviceKind === "phone"
          ? "Phone"
          : input.deviceKind === "tablet"
            ? "Tablet"
            : "Desktop",
      detail: "Web client. Session health is not verified.",
      tone: "info",
      href: "/settings/security",
    },
  ];
}

function formatRelative(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "—";
  const deltaMs = Date.now() - t;
  if (deltaMs < 0) return "just now";
  const deltaMin = Math.round(deltaMs / 60_000);
  if (deltaMin < 1) return "just now";
  if (deltaMin < 60) return `${deltaMin} min ago`;
  const deltaHr = Math.round(deltaMin / 60);
  if (deltaHr < 24) return `${deltaHr} h ago`;
  return `${Math.round(deltaHr / 24)} d ago`;
}
