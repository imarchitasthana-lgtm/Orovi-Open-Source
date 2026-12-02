import Link from "next/link";

import { cn } from "@/lib/utils/cn";

import type { StatusTone } from "../lib/status-grid";

export interface SettingsStatusTileProps {
  label: string;
  value: string;
  detail: string;
  tone: StatusTone;
  href: string;
  className?: string;
}

const TONE_DOT: Record<StatusTone, string> = {
  healthy: "bg-emerald-500",
  info: "bg-sky-500",
  warning: "bg-amber-500",
  attention: "bg-rose-500",
};

const TONE_TEXT: Record<StatusTone, string> = {
  healthy: "text-emerald-600 dark:text-emerald-400",
  info: "text-sky-600 dark:text-sky-400",
  warning: "text-amber-600 dark:text-amber-400",
  attention: "text-rose-600 dark:text-rose-400",
};

const TONE_CAPTION: Record<StatusTone, string> = {
  healthy: "Healthy",
  info: "Info",
  warning: "Watch",
  attention: "Attention",
};

/**
 * Single status tile on the SettingsHomeClient grid.
 *
 * Whole tile is a link to the relevant detail surface. Tone governs
 * the dot colour (left-top), the caption text, and is announced in
 * the aria-label so screen-reader users hear "AI core: Local · active".
 */
export function SettingsStatusTile({
  label,
  value,
  detail,
  tone,
  href,
  className,
}: SettingsStatusTileProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 shadow-sm",
        "transition-colors hover:border-primary/40",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
      aria-label={`${label}: ${value}`}
      data-tone={tone}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <span
          aria-hidden="true"
          className={cn("h-2 w-2 rounded-full", TONE_DOT[tone])}
        />
      </div>
      <p className="text-base font-medium text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground">{detail}</p>
      <p
        className={cn(
          "mt-1 text-[10px] font-semibold uppercase tracking-wide",
          TONE_TEXT[tone],
        )}
      >
        {TONE_CAPTION[tone]}
      </p>
    </Link>
  );
}
