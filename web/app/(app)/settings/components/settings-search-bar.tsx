"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";

import { cn } from "@/lib/utils/cn";

import { getSettingsCategory } from "../lib/categories";
import { settingsSearch } from "../lib/registry";

export interface SettingsSearchBarProps {
  className?: string;
  placeholder?: string;
  /** Maximum result rows in the dropdown. Default 8. */
  limit?: number;
}

/**
 * Client-side registry-driven search bar for /settings.
 *
 * Reads only from the static registry — no network, no debounce
 * timer needed for short lists. Submitting on Enter uses the Next
 * router so the navigation stays inside the client app rather
 * than triggering a full reload.
 */
export function SettingsSearchBar({
  className,
  placeholder = "Find a setting — try “dark mode”, “AI memory”, “quiet hours”",
  limit = 8,
}: SettingsSearchBarProps) {
  const router = useRouter();
  const inputId = useId();
  const resultsId = `${inputId}-results`;
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const results = useMemo(
    () => settingsSearch(query, { limit }),
    [query, limit],
  );

  const showResults = query.trim().length > 0;

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!showResults || results.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((idx) => Math.min(idx + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((idx) => Math.max(idx - 1, 0));
    } else if (event.key === "Enter") {
      const target = results[activeIndex];
      if (target) {
        event.preventDefault();
        router.push(target.href);
      }
    }
  }

  return (
    <div
      className={cn("relative", className)}
      role="search"
      aria-label="Find settings"
      data-testid="settings-searchbar"
    >
      <label htmlFor={inputId} className="sr-only">
        Find a setting
      </label>
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          id={inputId}
          type="search"
          inputMode="search"
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          spellCheck={false}
          aria-controls={resultsId}
          aria-expanded={showResults && results.length > 0}
          className="h-11 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-sm text-foreground shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {showResults && results.length > 0 ? (
        <ul
          id={resultsId}
          className="absolute left-0 right-0 top-full z-30 mt-1 grid gap-1 rounded-xl border border-border bg-popover p-2 shadow-lg"
        >
          {results.map((it, idx) => {
            const cat = getSettingsCategory(it.category);
            return (
              <li key={it.id}>
                <Link
                  href={it.href}
                  onClick={() => setQuery("")}
                  aria-selected={idx === activeIndex}
                  className={cn(
                    "flex flex-col gap-0.5 rounded-lg px-3 py-2 text-sm transition-colors",
                    idx === activeIndex
                      ? "bg-accent text-accent-foreground"
                      : "hover:bg-accent/60",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  )}
                  data-result-index={idx}
                >
                  <span className="font-medium text-foreground">
                    {it.label}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {cat?.label ?? it.category} · {it.description}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}

      {showResults && results.length === 0 ? (
        <div
          id={resultsId}
          className="absolute left-0 right-0 top-full z-30 mt-1 rounded-xl border border-border bg-popover p-4 text-sm text-muted-foreground shadow-lg"
        >
          No settings match “{query.trim()}”. Try a different keyword.
        </div>
      ) : null}
    </div>
  );
}
