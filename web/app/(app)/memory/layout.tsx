import { Brain } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils/cn";

/**
 * Memory Center — shared layout chrome.
 *
 * Server component. Every sub-route inherits the heading +
 * nav so deep links land with consistent context. Active state
 * comes from the request pathname so the layout never re-renders
 * the wrong tab.
 */
export default function MemoryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-6 md:p-8">
      <header className="space-y-2">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary"
          >
            <Brain className="h-5 w-5" />
          </span>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Memory Center
          </p>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
          What Orovi knows about you
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Every fact the AI has learned about you, suggestions it
          wants your permission to remember, and the controls that
          keep your memory owned by you. Nothing is ever saved
          silently.
        </p>
      </header>

      <nav
        className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-card/60 p-1 text-sm"
        aria-label="Memory Center sections"
      >
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "rounded-md px-3 py-1.5 text-muted-foreground transition-colors motion-safe:hover:bg-primary/5 motion-safe:hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
            )}
            aria-label={item.label}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="min-h-[40vh]">{children}</div>
    </div>
  );
}

const NAV_ITEMS: { href: string; label: string }[] = [
  { href: "/memory", label: "Home" },
  { href: "/memory/search", label: "Search" },
  { href: "/memory/personality", label: "Personality" },
  { href: "/memory/controls", label: "Controls" },
];
