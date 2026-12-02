"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { LANDING_PREVIEW } from "@/lib/constants/landing-demo";
import { site } from "@/config/site";

import { SneakPeekPreview } from "./sneak-peek-preview";

/**
 * Landing hero.
 *
 * Two-column composition: editorial copy on the left, the
 * `SneakPeekPreview` on the right. On mobile the copy stacks on
 * top of the preview — the preview is still the visual leader,
 * but the headline reads first.
 *
 * Entry motion: each block uses a small slide-up / fade-in with
 * a 60–80ms stagger. Suppressed entirely when the user prefers
 * reduced motion (handled by the global `motion-safe` /
 * `motion-reduce` utilities defined in globals.css).
 */
export function LandingHero() {
  const handlePreviewAnchor = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById("sneak-peek");
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    const firstTab = document.getElementById("sneak-peek-tab-today");
    firstTab?.focus({ preventScroll: true });
  };

  return (
    <section
      className="relative mx-auto w-full max-w-[1440px] px-6 pb-16 pt-12 sm:px-8 sm:pb-20 sm:pt-16 lg:pt-20"
    >
      {/* Decorative radial wash sitting under the hero. aria-hidden
          because it's pure atmosphere. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[640px] bg-[radial-gradient(ellipse_at_top,hsla(164,49%,58%,0.10),transparent_60%)]"
      />

      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
        {/* Copy column */}
        <div className="flex flex-col gap-8">
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-primary animate-fade-in motion-reduce:animate-none">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Personal growth, on purpose</span>
          </p>

          <h1
            className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-[3.75rem] animate-slide-up motion-reduce:animate-none"
            style={{ animationDelay: "60ms" }}
          >
            A calmer way to
            <br className="hidden sm:block" />{" "}
            <span className="text-foreground">move forward.</span>
          </h1>

          <p
            className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg animate-slide-up motion-reduce:animate-none"
            style={{ animationDelay: "140ms" }}
          >
            {site.description}
          </p>

          <div
            className="flex flex-wrap items-center gap-3 animate-slide-up motion-reduce:animate-none"
            style={{ animationDelay: "220ms" }}
          >
            <Button asChild size="lg" iconLabel="Explore Orovi">
              <Link href="/dashboard">
                <span>Explore Orovi</span>
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="lg"
              className="text-foreground"
            >
              <a href="#sneak-peek" onClick={handlePreviewAnchor}>
                <span>Watch the preview</span>
              </a>
            </Button>
          </div>

          <p
            className="flex items-center gap-2 text-xs text-muted-foreground animate-fade-in motion-reduce:animate-none"
            style={{ animationDelay: "320ms" }}
          >
            <span
              aria-hidden="true"
              className="inline-block h-1.5 w-1.5 rounded-full bg-primary"
            />
            {LANDING_PREVIEW.trust}
          </p>
        </div>

        {/* Preview column */}
        <div id="sneak-peek" className="relative">
          <SneakPeekPreview />
        </div>
      </div>
    </section>
  );
}
