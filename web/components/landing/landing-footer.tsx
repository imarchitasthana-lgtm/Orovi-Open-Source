"use client";

import Link from "next/link";
import { BookOpen, LineChart, NotebookPen, type LucideIcon } from "lucide-react";

import { site } from "@/config/site";

/**
 * Landing footer / closing proof.
 *
 * Three quiet rail cards:
 *   1. Journal  — "Capture what mattered."
 *   2. Reading  — "Read with intention."
 *   3. Insights — "Understand your patterns."
 *
 * Each is a short, single-sentence framing — not a feature list.
 * Followed by a thin strip with the brand, copyright, and two
 * low-emphasis links.
 *
 * The cards live BELOW the fold so they don't compete with the
 * hero. On mobile they're a single column. On tablet/desktop
 * they're a 3-up grid.
 */

interface Rail {
  Icon: LucideIcon;
  title: string;
  description: string;
}

// Pinned rather than `new Date().getFullYear()` so SSR and CSR
// never disagree at a year boundary (the only place the marketing
// page is rebuilt across midnight on Dec 31). The legal year is
// updated manually if the work shifts into a new calendar year.
const FOOTER_YEAR = 2025;

const RAILS: ReadonlyArray<Rail> = [
  {
    Icon: NotebookPen,
    title: "Capture what mattered.",
    description:
      "A short reflection each day becomes memory the rest of Orovi can reason about.",
  },
  {
    Icon: BookOpen,
    title: "Read with intention.",
    description:
      "Track what you're reading, what stuck, and what you'd like to come back to.",
  },
  {
    Icon: LineChart,
    title: "Understand your patterns.",
    description:
      "Trends across tasks, journal, and reading surfaced gently — never used to push you harder.",
  },
];

export function LandingFooter() {
  return (
    <footer
      role="contentinfo"
      className="border-t border-border/40 bg-background/40"
    >
      <div
        id="how-it-works"
        className="mx-auto w-full max-w-[1440px] px-6 py-16 sm:px-8"
      >
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {RAILS.map(({ Icon, title, description }) => (
            <li
              key={title}
              className="flex flex-col gap-3 rounded-2xl border border-border/40 bg-card/50 p-5"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary"
              >
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="text-base font-semibold text-foreground">
                {title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </li>
          ))}
        </ul>

        <div className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-border/40 pt-8 sm:flex-row sm:items-center">
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold tracking-tight text-foreground">
              {site.name}
            </span>
            <span className="text-xs text-muted-foreground">
              © {FOOTER_YEAR} {site.name}. All rights reserved.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <Link
              href="/privacy-policy"
              className="underline-offset-4 hover:text-foreground hover:underline"
            >
              Privacy
            </Link>
            <Link
              href="/terms-of-service"
              className="underline-offset-4 hover:text-foreground hover:underline"
            >
              Terms
            </Link>
            <Link href="/legal" className="underline-offset-4 hover:text-foreground hover:underline">All legal policies</Link>
            <Link
              href="/login"
              className="underline-offset-4 hover:text-foreground hover:underline"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
