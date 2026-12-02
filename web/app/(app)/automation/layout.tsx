import Link from "next/link";
import { History as HistoryIcon, Plus as PlusIcon, Settings as SettingsIcon } from "lucide-react";

/**
 * Automation route layout — section header + action bar. All four
 * pages under /automation/* inherit this shell so the chrome reads
 * as one consistent surface.
 *
 * Body content is rendered through `children`; the route page owns
 * the body via the canonical Automation* surface composites.
 */
export default function AutomationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <section className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-10 md:px-8 md:py-14">
      <AutomationShellHeader />
      {children}
    </section>
  );
}

function AutomationShellHeader() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Automations</h1>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          Calm automations that work on the routine you already have.
          Orovi drafts them, you approve every action.
        </p>
      </div>
      <nav className="flex flex-wrap items-center gap-2" aria-label="Automation shortcuts">
        <Link
          href="/automation/builder"
          className="inline-flex items-center gap-1.5 rounded-md border border-border/40 bg-card/60 px-3 py-2 text-sm transition hover:border-primary/40"
        >
          <PlusIcon className="h-3.5 w-3.5" />
          Builder
        </Link>
        <Link
          href="/automation/history"
          className="inline-flex items-center gap-1.5 rounded-md border border-border/40 bg-card/60 px-3 py-2 text-sm transition hover:border-primary/40"
        >
          <HistoryIcon className="h-3.5 w-3.5" />
          History
        </Link>
        <Link
          href="/automation/settings"
          className="inline-flex items-center gap-1.5 rounded-md border border-border/40 bg-card/60 px-3 py-2 text-sm transition hover:border-primary/40"
        >
          <SettingsIcon className="h-3.5 w-3.5" />
          Settings
        </Link>
      </nav>
    </header>
  );
}
