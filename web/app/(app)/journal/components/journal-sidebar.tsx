"use client";

import { Calendar as CalendarIcon, NotebookPen, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { SearchInput } from "@/components/ui/search-input";
import { cn } from "@/lib/utils/cn";

import { JournalCalendar } from "./journal-calendar";
import { JournalRecentList } from "./journal-recent-list";

const navItems = [
  { href: "/journal/today", label: "Today", icon: NotebookPen },
  { href: "/journal/calendar", label: "Calendar", icon: CalendarIcon },
  { href: "/journal/recent", label: "Recent", icon: NotebookPen },
  { href: "/journal/search", label: "Search", icon: Search },
];

export interface JournalSidebarProps {
  activeEntryId?: string;
}

/**
 * `<JournalSidebar>` — notebook navigation for the Journal workspace.
 *
 * Lives inside the journal layout. It keeps the user oriented with a
 * calendar, recent entries, and quick links to Today / Search. The
 * active entry is highlighted by `activeEntryId`.
 */
export function JournalSidebar({ activeEntryId }: JournalSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = useCallback(
    (query: string) => {
      setSearchQuery(query);
    },
    [],
  );

  const handleSearchKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== "Enter") return;
      const trimmed = searchQuery.trim();
      if (trimmed) {
        router.push(`/journal/search?q=${encodeURIComponent(trimmed)}`);
      }
    },
    [router, searchQuery],
  );

  return (
    <div className="flex h-full flex-col gap-6 py-4 pr-2">
      <nav aria-label="Journal navigation" className="space-y-1 px-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon aria-hidden="true" className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-1">
        <SearchInput
          placeholder="Search journal…"
          value={searchQuery}
          onChange={handleSearch}
          onClear={() => setSearchQuery("")}
          onKeyDown={handleSearchKeyDown}
          aria-label="Search journal entries"
        />
      </div>

      <section aria-label="Journal calendar" className="px-1">
        <JournalCalendar activeEntryId={activeEntryId} />
      </section>

      <section aria-label="Recent journal entries" className="flex-1 overflow-hidden px-1">
        <JournalRecentList activeEntryId={activeEntryId} />
      </section>
    </div>
  );
}
