"use client";

import { ArrowRight, Compass, Sprout } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, type EmptyStateProps } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils/cn";
import type { AnalyticsEmptyState } from "@/lib/analytics";

/**
 * AnalyticsEmpty — empty-state wrapper for /analytics.
 *
 * Three variants map to the same EmptyState primitive, only the
 * icon and tone change:
 *
 *   - `no_data`              → compass, muted tone
 *   - `post_onboarding_calm` → compass, primary tone
 *   - `growth_loaded`        → sprout, active tone
 *
 * Color is always paired with text + icon (no color-alone).
 */
export interface AnalyticsEmptyProps {
  empty: AnalyticsEmptyState;
}

export function AnalyticsEmpty({ empty }: AnalyticsEmptyProps) {
  const variantSpec = variantTone(empty.variant);

  const props: EmptyStateProps = {
    title: empty.headline,
    description: empty.body,
    action: (
      <Button asChild variant="default">
        <Link href={empty.primary_cta.href}>{empty.primary_cta.label}</Link>
      </Button>
    ),
    secondary: empty.secondary_cta ? (
      <Button asChild variant="outline">
        <Link href={empty.secondary_cta.href}>{empty.secondary_cta.label}</Link>
      </Button>
    ) : undefined,
    className: cn("border-border/30 bg-card/30", variantSpec.frameClass),
  };

  const calibration = (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
      <Badge variant={variantSpec.badge} className="text-[10px] uppercase tracking-[0.18em]">
        Day {empty.days_active} of calibration
      </Badge>
      <span className="text-[11px] text-muted-foreground">{variantSpec.helper}</span>
    </div>
  );

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-0 mx-auto h-40 max-w-2xl bg-[radial-gradient(circle_at_center,hsl(var(--primary)/0.18),transparent_70%)] blur-2xl"
      />
      <div className="relative z-10">
        <IconHero variant={variantSpec.iconVariant} />
        <EmptyState {...props} />
        {calibration}
      </div>
      <div className="mt-4 flex justify-center text-xs text-muted-foreground">
        <Link
          href="/inbox"
          className="inline-flex items-center gap-1 hover:text-foreground"
          prefetch={false}
        >
          Or open the inbox
          <ArrowRight aria-hidden="true" className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}

function IconHero({ variant }: { variant: "compass" | "sprout" }) {
  const Icon = variant === "compass" ? Compass : Sprout;
  return (
    <div className="mb-4 flex justify-center">
      <span className="inline-flex h-16 w-16 items-center justify-center rounded-full border border-border/30 bg-primary/10 text-primary">
        <Icon aria-hidden="true" className="h-7 w-7" />
      </span>
    </div>
  );
}

interface VariantSpec {
  badge: "secondary" | "focus" | "default";
  iconVariant: "compass" | "sprout";
  titleClass: string;
  frameClass: string;
  helper: string;
}

function variantTone(variant: AnalyticsEmptyState["variant"]): VariantSpec {
  switch (variant) {
    case "no_data":
      return {
        badge: "secondary",
        iconVariant: "compass",
        titleClass: "text-foreground",
        frameClass: "border-border/30",
        helper: "A few events will reveal your rhythm.",
      };
    case "post_onboarding_calm":
      return {
        badge: "focus",
        iconVariant: "compass",
        titleClass: "text-primary",
        frameClass: "border-primary/30",
        helper: "Orovi is still calibrating — keep the natural rhythm.",
      };
    case "growth_loaded":
      return {
        badge: "default",
        iconVariant: "sprout",
        titleClass: "text-foreground",
        frameClass: "border-emerald-300/30",
        helper: "Your baseline is set; subtle shifts now surface.",
      };
  }
}
