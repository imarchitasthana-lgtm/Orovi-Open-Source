"use client";

import { type ReactNode } from "react";

import {
  deriveCapabilityPack,
  useDeviceProfile,
  usePreferredInputMode,
  type AdaptiveShellShape,
  type CapabilityPack,
  type CapabilityProfile,
  type DeviceSurfaceProfile,
  type Orientation2,
} from "@/lib/responsive";

import { cn } from "@/lib/utils/cn";

/**
 * `DashboardByDevice` — single composition entry-point that resolves
 * the `CapabilityPack` for the current viewport + capability and
 * renders the right layout per shell shape. Pillars opt in by
 * supplying custom widgets per slot; the default slots return
 * placeholder content so the component compiles in any context.
 *
 * Slot map (closed):
 *   navigation         — left/top chrome.
 *   primary            — the day's main work area.
 *   ai_panel           — right AI panel (tablet+ only).
 *   sub_detail         — secondary detail column (desktop+ only).
 *   ambient_analytics  — analytics strip (ultrawide only).
 *   command_strip      — overlay strip (ultrawide only).
 *
 * The component never imports sibling-pillar components — it
 * composes user-supplied slots so it stays app-shell-neutral.
 */
export interface DashboardByDeviceSlots {
  navigation?: ReactNode;
  primary: ReactNode;
  ai_panel?: ReactNode;
  sub_detail?: ReactNode;
  ambient_analytics?: ReactNode;
  command_strip?: ReactNode;
}

export interface DashboardByDeviceProps {
  slots: DashboardByDeviceSlots;
  /** Override for tests / SSR. */
  surface?: DeviceSurfaceProfile;
  capability?: CapabilityProfile;
  orientation?: Orientation2;
  className?: string;
}

/**
 * Resolve the shell shape → CSS class table. Tailwind-safelist
 * only references fixed-class names so the JIT picks them up.
 */
const SHAPE_CLASSES: Record<AdaptiveShellShape, string> = {
  single_column: "grid grid-cols-1",
  two_column_compact: "grid grid-cols-12",
  two_column: "grid grid-cols-12",
  three_panel: "grid grid-cols-12",
  master_detail: "grid grid-cols-12",
  command_center: "grid grid-cols-12",
};

const SHAPE_GAP: Record<AdaptiveShellShape, string> = {
  single_column: "gap-4",
  two_column_compact: "gap-4",
  two_column: "gap-6",
  three_panel: "gap-4",
  master_detail: "gap-6",
  command_center: "gap-4",
};

/**
 * Wrap a slot to honor `panesColumns[slot]` if the shape is
 * column-based; vertical shapes apply full width.
 */
function gridSlot(
  pack: CapabilityPack,
  slot: keyof DashboardByDeviceSlots,
  node: ReactNode,
): ReactNode {
  const cols = pack.panesColumns[slot];
  const visible = pack.panesVisible[slot];
  if (pack.shape === "single_column") {
    if (!visible || slot !== "primary") return null;
    return <div key={slot}>{node}</div>;
  }
  const span = trackToSpan(visible, cols);
  if (span === null) return null;
  return (
    <div key={slot} className={span} data-pane={slot}>
      {node}
    </div>
  );
}

/**
 * Map 12-col grid tracks to Tailwind span class. `gridSlot` returns
 * null before reaching the table when `cols === 0`, so no row for 0.
 */
const TRACK_TO_SPAN: Record<number, string> = {
  1: "col-span-1",
  2: "col-span-2",
  3: "col-span-3",
  4: "col-span-4",
  5: "col-span-5",
  6: "col-span-6",
  7: "col-span-7",
  8: "col-span-8",
  9: "col-span-9",
  10: "col-span-10",
  11: "col-span-11",
  12: "col-span-12",
};

function trackToSpan(visible: boolean, cols: number): string | null {
  if (!visible || cols === 0) return null;
  return TRACK_TO_SPAN[cols] ?? "col-span-12";
}

function defaultForSurface(
  surface: DeviceSurfaceProfile,
): Pick<DashboardByDeviceSlots, "navigation" | "primary" | "ai_panel" | "sub_detail" | "ambient_analytics"> {
  return {
    navigation: <DefaultNavigation surface={surface} />,
    primary: <DefaultPrimary surface={surface} />,
    ai_panel: <DefaultAIPanel surface={surface} />,
    sub_detail: <DefaultSubDetail surface={surface} />,
    ambient_analytics: <DefaultAmbientAnalytics surface={surface} />,
  };
}

function DefaultNavigation({ surface }: { surface: DeviceSurfaceProfile }) {
  return (
    <div className="grid gap-1 rounded-lg border border-border bg-card/40 p-3 text-[11px] text-muted-foreground">
      <span className="font-medium text-foreground">Orovi</span>
      <span>surface: {surface}</span>
    </div>
  );
}

function DefaultPrimary({ surface }: { surface: DeviceSurfaceProfile }) {
  return (
    <div className="grid gap-3">
      <div className="rounded-lg border border-border bg-card/40 p-4">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">Today</p>
        <p className="mt-1 text-base font-medium text-foreground">Good morning.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Orovi adapts the dashboard to your {surface.replace("_", " ")} device.
        </p>
      </div>
    </div>
  );
}

function DefaultAIPanel({ surface }: { surface: DeviceSurfaceProfile }) {
  return (
    <div className="rounded-lg border border-border bg-card/40 p-3 text-sm">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">Orovi AI</p>
      <p className="mt-1 text-foreground">Ask anything about today.</p>
    </div>
  );
}

function DefaultSubDetail({ surface }: { surface: DeviceSurfaceProfile }) {
  return (
    <div className="rounded-lg border border-border bg-card/30 p-3 text-sm">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">Sub-detail</p>
      <p className="mt-1 text-foreground">Available on {surface.replace("_", " ")}.</p>
    </div>
  );
}

function DefaultAmbientAnalytics({ surface }: { surface: DeviceSurfaceProfile }) {
  return (
    <div className="rounded-lg border border-border bg-card/30 p-3 text-sm">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">Analytics</p>
      <p className="mt-1 text-foreground">Pinned to {surface.replace("_", " ")} edge.</p>
    </div>
  );
}

/**
 * Main export. Resolve the pack, then dispatch the layout.
 */
export function DashboardByDevice({
  slots,
  surface,
  capability,
  orientation,
  className,
}: DashboardByDeviceProps) {
  const device = useDeviceProfile();
  const caps = usePreferredInputMode();
  const resolvedSurface: DeviceSurfaceProfile =
    surface ?? (device.profile === "mobile" ? "phone_large" : device.profile === "tablet" ? "tablet_landscape" : "desktop");
  const resolvedCapability: CapabilityProfile = capability ?? caps.profile;
  const resolvedOrientation: Orientation2 =
    orientation ?? (device.orientation === "portrait" ? "portrait" : "landscape");

  const pack = deriveCapabilityPack({
    surface: resolvedSurface,
    orientation: resolvedOrientation,
    capability: resolvedCapability,
  });

  const defaults = defaultForSurface(resolvedSurface);
  const composed: DashboardByDeviceSlots = {
    ...defaults,
    ...slots,
  };

  return (
    <section
      data-testid="dashboard-by-device"
      data-shape={pack.shape}
      data-surface={resolvedSurface}
      data-capability={resolvedCapability}
      aria-label="Dashboard"
      className={cn(SHAPE_CLASSES[pack.shape], SHAPE_GAP[pack.shape], className)}
    >
      {gridSlot(pack, "navigation", composed.navigation ?? null)}
      {gridSlot(pack, "primary", composed.primary)}
      {gridSlot(pack, "ai_panel", composed.ai_panel ?? null)}
      {gridSlot(pack, "sub_detail", composed.sub_detail ?? null)}
      {gridSlot(pack, "ambient_analytics", composed.ambient_analytics ?? null)}
      {pack.panesVisible.command_strip && composed.command_strip ? (
        <div className="col-span-12" data-pane="command_strip">
          {composed.command_strip}
        </div>
      ) : null}
    </section>
  );
}

export default DashboardByDevice;
