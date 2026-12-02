import Link from "next/link";
import { History as HistoryIcon, Settings as SettingsIcon, Plus as PlusIcon } from "lucide-react";

export default function FocusLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <section className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-10 md:px-8 md:py-14">
      <FocusShellHeader />
      {children}
    </section>
  );
}

function FocusShellHeader() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Focus</h1>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          One quiet space to enter deep work, park distractions, and notice your own growth over time.
        </p>
      </div>
      <nav className="flex flex-wrap items-center gap-2" aria-label="Focus shortcuts">
        <Link
          href="/focus/start"
          className="inline-flex items-center gap-1.5 rounded-md border border-border/40 bg-card/60 px-3 py-2 text-sm transition hover:border-focus/40"
        >
          <PlusIcon className="h-3.5 w-3.5" />
          Plan session
        </Link>
        <Link
          href="/focus/history"
          className="inline-flex items-center gap-1.5 rounded-md border border-border/40 bg-card/60 px-3 py-2 text-sm transition hover:border-focus/40"
        >
          <HistoryIcon className="h-3.5 w-3.5" />
          History
        </Link>
        <Link
          href="/focus/settings"
          className="inline-flex items-center gap-1.5 rounded-md border border-border/40 bg-card/60 px-3 py-2 text-sm transition hover:border-focus/40"
        >
          <SettingsIcon className="h-3.5 w-3.5" />
          Settings
        </Link>
      </nav>
    </header>
  );
}
