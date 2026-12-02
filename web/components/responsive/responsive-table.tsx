"use client";

import { type ReactNode } from "react";

import { Card } from "@/components/ui/card";
import {
  useDeviceProfile,
  type DeviceSurfaceProfile,
} from "@/lib/responsive";

import { cn } from "@/lib/utils/cn";

/**
 * One column — closed shape, no optional frills. Adding a column
 * type forces an update here so missing branches become compile-time
 * errors.
 */
export interface ResponsiveTableColumn<T> {
  key: string;
  label: string;
  /**
   * Pure projection of a row to a renderable string. Components
   * rarely need JSX in tables; if a column does, use render instead.
   */
  value(row: T): string | number;
  /**
   * True if the column should also appear in the phone card list.
   * Defaults to true; set false to hide non-essential columns on
   * compact view.
   */
  include_when_compact?: boolean;
  /** Optional JSX render — used as a fallback when `value` is too coarse. */
  render?(row: T): ReactNode;
}

const COMPACT_LIMIT = 3;

export interface ResponsiveTableProps<T> {
  columns: ResponsiveTableColumn<T>[];
  rows: T[];
  /** Stable key extractor. */
  rowKey(row: T): string;
  /** Optional empty-state copy. */
  empty?: ReactNode;
  /**
   * Override for tests / SSR. When omitted, uses
   * `useDeviceProfile().profile`.
   */
  surface?: DeviceSurfaceProfile;
  /** Force a specific rendering mode (overrides the derived default). */
  force?: "compact" | "table";
  className?: string;
}

/**
 * Pick the rendering mode by profile. Phone-surface buckets get
 * the card list; tablet+ get the table.
 */
function pickMode(
  surface: DeviceSurfaceProfile,
  forced: "compact" | "table" | undefined,
  touch: boolean,
): "compact" | "table" {
  if (forced) return forced;
  if (touch) return "compact";
  if (surface === "phone_small" || surface === "phone_large") return "compact";
  return "table";
}

/**
 * `ResponsiveTable` — full data-table on desktop/precision; compact
 * card list on phone/touch. Single component, single API.
 *
 * Use for: AI permissions, security events, automations list, sync
 * outbox. Anywhere a tabular view would crowd the user on phone but
 * feels native on desktop.
 */
export function ResponsiveTable<T>({
  columns,
  rows,
  rowKey,
  empty,
  surface,
  force,
  className,
}: ResponsiveTableProps<T>) {
  const device = useDeviceProfile();
  const s: DeviceSurfaceProfile =
    surface ?? (device.profile === "mobile" ? "phone_large" : device.profile === "tablet" ? "tablet_landscape" : "desktop");
  const touch = device.pointer.coarse || device.profile === "mobile";
  const mode = pickMode(s, force, touch);

  if (mode === "compact") {
    return <CompactCardList<T> columns={columns} rows={rows} rowKey={rowKey} empty={empty} className={className} />;
  }
  return <FullTable<T> columns={columns} rows={rows} rowKey={rowKey} empty={empty} className={className} />;
}

function CompactCardList<T>({
  columns,
  rows,
  rowKey,
  empty,
  className,
}: {
  columns: ResponsiveTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  empty?: ReactNode;
  className?: string;
}) {
  if (rows.length === 0) return <>{empty}</>;
  const visibleColumns = columns.filter((c) => c.include_when_compact !== false).slice(0, COMPACT_LIMIT);
  return (
    <ul
      data-testid="responsive-table-compact"
      className={cn("grid gap-2", className)}
    >
      {rows.map((row) => (
        <li key={rowKey(row)}>
          <Card className="grid gap-1 p-4">
            {visibleColumns.map((c) => (
              <div key={c.key} className="flex items-start justify-between gap-3">
                <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  {c.label}
                </span>
                <span className="text-right text-sm text-foreground">
                  {c.render ? c.render(row) : c.value(row)}
                </span>
              </div>
            ))}
          </Card>
        </li>
      ))}
    </ul>
  );
}

function FullTable<T>({
  columns,
  rows,
  rowKey,
  empty,
  className,
}: {
  columns: ResponsiveTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  empty?: ReactNode;
  className?: string;
}) {
  if (rows.length === 0) return <>{empty}</>;
  return (
    <div
      data-testid="responsive-table-full"
      className={cn("overflow-x-auto rounded-lg border border-border", className)}
    >
      <table className="w-full text-sm">
        <thead className="bg-card/40 text-[11px] uppercase tracking-wide text-muted-foreground">
          <tr>
            {columns.map((c) => (
              <th key={c.key} className="px-3 py-2 text-left font-medium">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/40">
          {rows.map((row) => (
            <tr key={rowKey(row)} className="hover:bg-card/40">
              {columns.map((c) => (
                <td key={c.key} className="px-3 py-2 align-top text-sm text-foreground">
                  {c.render ? c.render(row) : c.value(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ResponsiveTable;
