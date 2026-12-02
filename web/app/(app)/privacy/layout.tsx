import Link from "next/link";
import {
  Database as DatabaseIcon,
  ShieldCheck as ShieldCheckIcon,
  Download as DownloadIcon,
} from "lucide-react";

/**
 * Privacy Center layout — section header + action bar. All five
 * routes under /privacy/* inherit this shell so the chrome reads
 * as one consistent surface.
 */
export default function PrivacyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <section className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-10 md:px-8 md:py-14">
      <PrivacyShellHeader />
      {children}
    </section>
  );
}

function PrivacyShellHeader() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Privacy Center</h1>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          Your data is yours. See what Orovi stores, control what AI
          can do with it, and leave with everything whenever you want.
        </p>
      </div>
      <nav className="flex flex-wrap items-center gap-2" aria-label="Privacy shortcuts">
        <Link
          href="/privacy"
          className="inline-flex items-center gap-1.5 rounded-md border border-border/40 bg-card/60 px-3 py-2 text-sm transition hover:border-primary/40"
        >
          <DatabaseIcon className="h-3.5 w-3.5" />
          Overview
        </Link>
        <Link
          href="/privacy/memory"
          className="inline-flex items-center gap-1.5 rounded-md border border-border/40 bg-card/60 px-3 py-2 text-sm transition hover:border-primary/40"
        >
          <ShieldCheckIcon className="h-3.5 w-3.5" />
          Memory
        </Link>
        <Link
          href="/privacy/security"
          className="inline-flex items-center gap-1.5 rounded-md border border-border/40 bg-card/60 px-3 py-2 text-sm transition hover:border-primary/40"
        >
          <ShieldCheckIcon className="h-3.5 w-3.5" />
          Security
        </Link>
        <Link
          href="/privacy/export"
          className="inline-flex items-center gap-1.5 rounded-md border border-border/40 bg-card/60 px-3 py-2 text-sm transition hover:border-primary/40"
        >
          <DownloadIcon className="h-3.5 w-3.5" />
          Export
        </Link>
      </nav>
    </header>
  );
}
