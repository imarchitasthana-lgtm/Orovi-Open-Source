"use client";

import * as React from "react";
import { Search } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import { WIDGET_REGISTRY } from "@/lib/widgets/registry";
import type { WidgetInstance, WidgetKind } from "@/lib/widgets/types";

/**
 * `<WidgetAddMenu>` — closed-set widget picker.
 *
 * Dropdown opened from the toolbar "Add widget" affordance. The
 * menu lists every registered kind (10 first-party + any plugin
 * installs) and lets the user preview size chips before committing.
 *
 * The component does NOT call dispatch — it surfaces `onAdd` with
 * a fully-formed `WidgetInstance` and the caller applies the
 * reducer event. This is the only responsible shape; the menu
 * intentionally doesn't know about workspace IDs.
 */

export interface WidgetAddMenuProps {
  /** Filter to kinds not already in the workspace (defaults to all). */
  exclude?: readonly WidgetKind[];
  onAdd: (widget: WidgetInstance) => void;
  onDismiss: () => void;
  className?: string;
}

export function WidgetAddMenu({
  exclude = [],
  onAdd,
  onDismiss,
  className,
}: WidgetAddMenuProps) {
  const [query, setQuery] = React.useState("");
  const ref = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) onDismiss();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDismiss();
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [onDismiss]);

  const filtered = React.useMemo(() => {
    const lower = query.trim().toLowerCase();
    if (!lower) return WIDGET_REGISTRY;
    return WIDGET_REGISTRY.filter((def) => {
      if (def.label.toLowerCase().includes(lower)) return true;
      if (def.description.toLowerCase().includes(lower)) return true;
      return def.keywords.some((k) => k.includes(lower));
    });
  }, [query]);

  const available = filtered.filter((d) => !exclude.includes(d.kind));
  const already = filtered.filter((d) => exclude.includes(d.kind));

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="Add widget"
      className={cn(
        "absolute right-0 top-12 z-40 w-[min(420px,calc(100vw-2rem))] origin-top-right rounded-2xl border border-border/40 bg-card/95 p-3 shadow-elev-3",
        className,
      )}
    >
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          autoFocus
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search widgets"
          placeholder="Search widgets"
          className="w-full rounded-lg border border-border bg-bg/60 py-2 pl-9 pr-3 text-sm text-foreground outline-none focus:border-primary"
        />
      </div>

      <div className="mt-3 max-h-72 overflow-y-auto">
        {available.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">
            No widgets match. Try a different search.
          </p>
        ) : (
          <ul className="space-y-1">
            {available.map((def) => (
              <li key={def.kind}>
                <button
                  type="button"
                  onClick={() =>
                    onAdd({
                      id: `w-${def.kind}-add-${Date.now()}`,
                      kind: def.kind,
                      size: def.defaultSize,
                      priority: def.defaultPriority,
                      position: def.defaultPosition,
                      hidden: false,
                    })
                  }
                  className="flex w-full items-start gap-3 rounded-xl border border-transparent px-2 py-2 text-left transition-colors hover:border-border/40 hover:bg-card/70"
                >
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary"
                  >
                    <PlusCircleStub />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-foreground">
                      {def.label}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {def.description}
                    </span>
                    <span className="mt-1 inline-flex flex-wrap gap-1">
                      {def.supportedSizes.map((s) => (
                        <span
                          key={s}
                          className="rounded-full border border-border bg-card/60 px-2 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground"
                        >
                          {s}
                        </span>
                      ))}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {already.length > 0 ? (
          <div className="mt-3 border-t border-border/30 pt-2">
            <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Already in this workspace
            </p>
            <ul className="space-y-0.5">
              {already.map((def) => (
                <li
                  key={def.kind}
                  className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs text-muted-foreground"
                >
                  <span>{def.label}</span>
                  <span aria-hidden="true">added</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Inline SVG stub — keeps the menu free of icon imports and
 *  ships a deterministic teal "+" suitable for the picker. */
function PlusCircleStub() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  );
}
