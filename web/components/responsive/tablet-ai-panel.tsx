"use client";

import { useState } from "react";

import { PanelRightClose, PanelRightOpen, Sparkles } from "lucide-react";

import {
  AI_PANEL_DEFAULT_STATE,
  useDeviceProfile,
  type AIPanelProjection,
  type AIPanelState,
} from "@/lib/responsive";
import { cn } from "@/lib/utils/cn";
import { TouchTarget } from "./touch-target";

/**
 * TabletAIPanel — the right AI dock visible at the tablet and
 * desktop breakpoints. Hidden on mobile.
 *
 * Three states: `open` (full dock visible), `collapsed` (rail only,
 * with toggle button), `hidden` (no chrome, accessible via the
 * command palette). State is owned by this component so desktop
 * and tablet users can pin/unpin without affecting the global UI
 * provider.
 */

const EMPTY_PROJECTION: AIPanelProjection = {
  state: "collapsed",
  greeting: "Orovi is here. Ask anything about today.",
  prompts: [],
  status: "idle",
};

export interface TabletAIPanelProps {
  /** Optional override for the static projection passed in. */
  projection?: AIPanelProjection;
  className?: string;
}

export function TabletAIPanel({ projection = EMPTY_PROJECTION, className }: TabletAIPanelProps) {
  const device = useDeviceProfile();
  const initial: AIPanelState = AI_PANEL_DEFAULT_STATE[device.profile];
  const [state, setState] = useState<AIPanelState>(initial);

  if (device.profile === "mobile") return null;

  const isOpen = state === "open";
  const collapsed = state === "collapsed";

  return (
    <aside
      aria-label="Orovi AI"
      data-testid="tablet-ai-panel"
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 border-l border-border bg-card md:block",
        isOpen ? "w-80" : "w-12",
        "transition-[width] duration-200 ease-out",
        className,
      )}
    >
      <div className="flex h-full flex-col">
        <header className="border-border/60 flex items-center justify-between border-b px-3 py-3">
          <div
            className={cn(
              "flex items-center gap-2 text-sm font-medium text-foreground",
              collapsed && "sr-only",
            )}
          >
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Orovi AI</span>
          </div>
          <TouchTarget label={isOpen ? "Collapse AI panel" : "Expand AI panel"}>
            <button
              type="button"
              onClick={() => setState(isOpen ? "collapsed" : "open")}
              aria-pressed={isOpen}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground",
                "hover:bg-secondary hover:text-foreground",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              {isOpen ? (
                <PanelRightClose className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelRightOpen className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </TouchTarget>
        </header>

        {isOpen ? (
          <div className="flex-1 overflow-y-auto px-4 py-4">
            <p className="text-sm text-foreground">{projection.greeting}</p>
            <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
              Status: <span className="text-success">{projection.status}</span>
            </p>
            <section aria-label="Suggested prompts" className="mt-6 grid gap-2">
              {projection.prompts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={cn(
                    "group flex items-start gap-3 rounded-lg border border-border bg-background p-3 text-left text-sm",
                    "hover:border-primary/50 hover:bg-primary/5 transition-colors duration-150",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  )}
                >
                  <Sparkles className="mt-0.5 h-4 w-4 text-primary" aria-hidden="true" />
                  <span className="flex-1 leading-snug text-foreground">{p.label}</span>
                </button>
              ))}
            </section>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center py-4">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
        )}
      </div>
    </aside>
  );
}

export default TabletAIPanel;
