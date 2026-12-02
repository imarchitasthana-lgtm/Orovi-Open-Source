"use client";

import { ArrowUpRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import {
  LANDING_PREVIEW,
  type PreviewView,
} from "@/lib/constants/landing-demo";

/**
 * Sneak-peek preview.
 *
 * The centerpiece of the landing page hero. Owns a tiny piece of
 * local UI state (`view`) plus an opt-in auto-cycle timer. None of
 * the data it renders comes from the API, auth, or the wall clock —
 * see `landing-demo.ts` for the deterministic content. That makes
 * the preview reliable for video recording and for crawlers.
 *
 * Accessibility:
 *   - The state strip is a role="tablist" with keyboard arrows.
 *   - `aria-live="polite"` on the body so readers announce the
 *     active tab when a user switches it manually.
 *   - The decorative window dots are aria-hidden.
 *   - Reduced motion: no auto-cycle, no slide-in animation.
 */
const VIEW_CYCLE_MS = 6500;

export function SneakPeekPreview() {
  const [view, setView] = useState<PreviewView>("today");
  const [autoCycle, setAutoCycle] = useState(true);
  const prefersReducedMotion = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    /**
     * Symmetric: a user flipping reduced-motion back ON mid-session
     * stops the auto-cycle, and flipping it back OFF does not
     * resume it (manual user intent wins). The MQ listener only
     * ever sets autoCycle to false.
     */
    prefersReducedMotion.current = mq.matches;
    if (mq.matches) setAutoCycle(false);

    const handler = (event: MediaQueryListEvent) => {
      prefersReducedMotion.current = event.matches;
      if (event.matches) setAutoCycle(false);
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (!autoCycle) return;
    const id = setInterval(() => {
      setView((prev) =>
        prev === "today" ? "journal" : prev === "journal" ? "chat" : "today",
      );
    }, VIEW_CYCLE_MS);
    return () => clearInterval(id);
  }, [autoCycle]);

  const tabs: ReadonlyArray<{ id: PreviewView; label: string }> = useMemo(
    () => [
      { id: "today", label: LANDING_PREVIEW.stateLabels.today },
      { id: "journal", label: LANDING_PREVIEW.stateLabels.journal },
      { id: "chat", label: LANDING_PREVIEW.stateLabels.chat },
    ],
    [],
  );

  const onTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const order: PreviewView[] = ["today", "journal", "chat"];
    const currentIndex = order.indexOf(view);
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      const next = order[(currentIndex + 1) % order.length]!;
      setView(next);
      setAutoCycle(false);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = order[(currentIndex - 1 + order.length) % order.length]!;
      setView(next);
      setAutoCycle(false);
    }
  };

  return (
    <div
      className="relative mx-auto w-full max-w-[640px] lg:max-w-none"
      aria-label="Interactive preview of the Orovi dashboard"
    >
      {/* Subtle ambient glow behind the frame — purely decorative. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 mx-auto h-[110%] w-[110%] translate-y-2 rounded-[2.5rem] bg-[radial-gradient(ellipse_at_center,hsla(164,49%,58%,0.12),transparent_60%)] blur-2xl"
      />

      {/* State strip — sits on top of the frame. */}
      <div
        role="tablist"
        aria-label="Preview view"
        className="mb-4 inline-flex h-10 items-center gap-1 rounded-full border border-border/40 bg-card/70 p-1 text-sm shadow-elevation1 backdrop-blur"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === view;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`sneak-peek-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls="sneak-peek-panel"
              tabIndex={isActive ? 0 : -1}
              onClick={() => {
                setView(tab.id);
                setAutoCycle(false);
              }}
              onKeyDown={onTabKeyDown}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Window-ish frame with snapshot inside. */}
      <div
        id="sneak-peek-panel"
        role="tabpanel"
        aria-live="polite"
        aria-labelledby={`sneak-peek-tab-${view}`}
        className="relative overflow-hidden rounded-3xl border border-border/50 bg-card/90 shadow-elevation3 ring-1 ring-inset ring-white/[0.04]"
      >
        {/* Window chrome */}
        <div className="flex items-center gap-2 border-b border-border/40 px-5 py-3">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" />
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" />
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" />
          <span className="ml-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Orovi · Today
          </span>
        </div>

        <div className="grid gap-4 p-5 sm:p-7">
          <PreviewGreeting />
          <PreviewMetrics />
          {view === "today" ? <PreviewTwoColumn /> : null}
          {view === "journal" ? <PreviewJournal /> : null}
          {view === "chat" ? <PreviewChat /> : null}
        </div>
      </div>

      {/* Tiny caption so visitors know the preview is illustrative. */}
      <p className="mt-3 px-2 text-xs text-muted-foreground">
        Interactive preview · Representative, not your real data.
      </p>
    </div>
  );
}

function PreviewGreeting() {
  const { salutation, name, subtitle } = LANDING_PREVIEW.greeting;
  return (
    <header className="space-y-1.5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
        Today
      </p>
      <h3 className="text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
        {salutation}, {name}
      </h3>
      <p className="text-sm text-muted-foreground">{subtitle}</p>
    </header>
  );
}

function PreviewMetrics() {
  return (
    <ul className="grid grid-cols-3 gap-3">
      {LANDING_PREVIEW.metrics.map((metric) => (
        <li
          key={metric.label}
          className="rounded-xl border border-border/40 bg-background/40 px-3 py-2.5"
        >
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {metric.label}
          </p>
          <p
            className={cn(
              "mt-1 font-semibold tabular-nums",
              metric.tone === "primary" ? "text-primary" : "text-foreground",
            )}
          >
            {metric.value}
          </p>
        </li>
      ))}
    </ul>
  );
}

function PreviewTwoColumn() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Up next */}
      <section
        aria-label="Up next preview"
        className="rounded-2xl border border-border/40 bg-background/40 p-4"
      >
        <header className="mb-3 flex items-center justify-between">
          <h4 className="text-sm font-semibold text-foreground">Up next</h4>
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Today
          </span>
        </header>
        <ul className="flex flex-col gap-2">
          {LANDING_PREVIEW.tasks.map((task, idx) => (
            <li
              key={task.title}
              className="flex items-center gap-3 rounded-xl border border-border/40 bg-card/60 px-3 py-2.5"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "h-5 w-5 shrink-0 rounded-full border-2",
                  idx === 0
                    ? "border-primary bg-primary/15"
                    : "border-border bg-transparent",
                )}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {task.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {task.priority} priority · {task.when}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Reflection */}
      <section
        aria-label="Today's reflection preview"
        className="flex flex-col rounded-2xl border border-border/40 bg-background/40 p-4"
      >
        <header className="mb-3 flex items-center justify-between">
          <h4 className="text-sm font-semibold text-foreground">
            Today&rsquo;s reflection
          </h4>
          <span className="text-[11px] font-medium uppercase tracking-wider text-primary">
            In progress
          </span>
        </header>
        <blockquote className="relative rounded-xl border-l-2 border-primary/70 bg-secondary/30 p-3 text-sm leading-relaxed text-foreground">
          {LANDING_PREVIEW.journal.excerpt}
        </blockquote>
        <Button asChild size="sm" className="mt-4 self-start" iconLabel="Continue writing in Orovi">
          <Link href="/dashboard">
            <span>Continue writing</span>
            <ArrowUpRight aria-hidden="true" />
          </Link>
        </Button>
      </section>
    </div>
  );
}

function PreviewJournal() {
  return (
    <section
      aria-label="Journal view"
      className="rounded-2xl border border-border/40 bg-background/40 p-5"
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        {LANDING_PREVIEW.journal.kicker}
      </p>
      <h4 className="mt-1 text-xl font-semibold tracking-tight text-foreground">
        Today&rsquo;s reflection
      </h4>
      <p className="mt-1 text-xs text-muted-foreground">
        {LANDING_PREVIEW.journal.wordCount} words · Consistency builds memory.
      </p>
      <p className="mt-4 text-base leading-relaxed text-foreground">
        {LANDING_PREVIEW.journal.excerpt}
      </p>
      <div className="mt-5 flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3">
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary/15 text-primary"
        >
          <Sparkles aria-hidden="true" className="h-4 w-4" />
        </span>
        <div>
          <p className="text-sm font-semibold text-foreground">
            {LANDING_PREVIEW.journal.insight}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {LANDING_PREVIEW.journal.insightDetail}
          </p>
        </div>
      </div>
    </section>
  );
}

function PreviewChat() {
  return (
    <section
      aria-label="Chat view"
      className="rounded-2xl border border-border/40 bg-background/40 p-5"
    >
      <div className="flex flex-col gap-4">
        <div className="ml-auto max-w-[85%] rounded-2xl border border-border/40 bg-card/70 px-4 py-3 text-sm text-foreground">
          {LANDING_PREVIEW.chat.question}
        </div>
        <div className="max-w-[95%] rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm leading-relaxed text-foreground">
          {LANDING_PREVIEW.chat.answer}
        </div>
      </div>
    </section>
  );
}
