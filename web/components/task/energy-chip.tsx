"use client";

import {
  Briefcase,
  Brain,
  GraduationCap,
  Lightbulb,
  ShoppingBag,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";
import type { EnergyClass } from "@/lib/tasks/energy-classification";

/**
 * `<EnergyChip>` — energy classification pill.
 *
 * Reuses the canonical `<Badge>` primitive so future renames and
 * styling changes flow through automatically. The leading lucide
 * icon is decorative (`aria-hidden`) and the accessible label is
 * the visible text itself. If `ariaLabel` is supplied by the caller
 * (e.g. for screen-reader-only description), it overrides.
 */

const COPY: Record<EnergyClass, string> = {
  deep_focus: "Deep focus",
  creative: "Creative",
  quick_win: "Quick win",
  admin: "Admin",
  learning: "Learning",
  errands: "Errands",
};

const ICON: Record<EnergyClass, LucideIcon> = {
  deep_focus: Brain,
  creative: Lightbulb,
  quick_win: Zap,
  admin: Briefcase,
  learning: GraduationCap,
  errands: ShoppingBag,
};

export interface EnergyChipProps {
  energy: EnergyClass;
  className?: string;
  /** Optional override for screen-reader announcement. */
  ariaLabel?: string;
}

export function EnergyChip({ energy, className, ariaLabel }: EnergyChipProps) {
  const Icon = ICON[energy];
  const label = COPY[energy];
  return (
    <Badge
      variant="outline"
      aria-label={ariaLabel ?? label}
      className={cn("gap-1 bg-transparent", className)}
    >
      <Icon aria-hidden="true" className="h-3 w-3" />
      <span>{label}</span>
    </Badge>
  );
}
