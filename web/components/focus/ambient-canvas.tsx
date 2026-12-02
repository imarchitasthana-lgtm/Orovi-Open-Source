"use client";

import { useEffect } from "react";

import { AMBIENT_VARIANT_DESCRIPTION, AMBIENT_VARIANT_LABEL } from "@/lib/focus/constants";
import type { AmbientVariant } from "@/lib/focus/types";

/**
 * Ambient canvas — applies a background variant for the duration of
 * the active session. Three closed-set variants:
 *
 *   - library: warm wood tones, paper grain overlay
 *   - forest: organic greens, slow gradient breath
 *   - void: absolute minimalism, pure deep work
 *
 * The canvas applies a data-attribute so global CSS can swap palettes
 * without re-rendering React children.
 */
export function AmbientCanvas({
  variant,
  children,
}: {
  variant: AmbientVariant;
  children: React.ReactNode;
}) {
  useEffect(() => {
    document.body.dataset.ambient = variant;
    return () => {
      if (document.body.dataset.ambient === variant) {
        delete document.body.dataset.ambient;
      }
    };
  }, [variant]);

  return (
    <div data-ambient-canvas={variant} className="relative">
      <div
        aria-hidden
        data-variant={variant}
        className={
          "pointer-events-none absolute inset-0 -z-10 transition-[background] motion-safe:duration-700 " +
          (variant === "library"
            ? "bg-gradient-to-br from-amber-50/5 via-card to-card"
            : variant === "forest"
              ? "bg-gradient-to-br from-emerald-900/15 via-card to-card"
              : "bg-gradient-to-br from-background via-card to-background")
        }
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.06] mix-blend-overlay bg-[radial-gradient(circle_at_top_right,white,transparent_60%)]"
      />
      <span className="sr-only">
        Ambient mode: {AMBIENT_VARIANT_LABEL[variant]} — {AMBIENT_VARIANT_DESCRIPTION[variant]}
      </span>
      {children}
    </div>
  );
}
