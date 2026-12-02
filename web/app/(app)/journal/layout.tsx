"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { JournalAIAccess } from "./components/journal-ai-access";
import { JournalSidebar } from "./components/journal-sidebar";

interface JournalLayoutProps {
  children: ReactNode;
}

/** Returns the UUID path segment if the current route is `/journal/:uuid`. */
function entryIdFromPathname(pathname: string): string | undefined {
  if (!pathname.startsWith("/journal/")) return undefined;
  const segment = pathname.split("/")[2];
  if (!segment) return undefined;
  // Loose UUID shape check so we don't pass "today" or "search" down as an id.
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidPattern.test(segment) ? segment : undefined;
}

/**
 * Journal workspace layout.
 *
 * Renders a notebook-style two-pane shell inside the authenticated
 * AppShell. The left sidebar is sticky on desktop and contains the
 * calendar, recent entries, and quick navigation. The right pane is
 * the writing surface (or search results). On mobile the sidebar is
 * hidden; the same navigation is reachable from the writing surface
 * header and the global command palette.
 */
export default function JournalLayout({ children }: JournalLayoutProps) {
  const pathname = usePathname();
  const activeEntryId = entryIdFromPathname(pathname);

  return (
    <div className="flex flex-1 flex-col gap-6 md:flex-row">
      <aside className="hidden w-full md:block md:w-72 lg:w-80">
        <div className="sticky top-6 max-h-[calc(100vh-4rem-1rem)] overflow-y-auto">
          <JournalSidebar activeEntryId={activeEntryId} />
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <JournalAIAccess />
        {children}
      </main>
    </div>
  );
}
