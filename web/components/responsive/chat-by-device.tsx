"use client";

import { useState, type ReactNode } from "react";

import { useDeviceProfile, type DeviceSurfaceProfile } from "@/lib/responsive";
import { cn } from "@/lib/utils/cn";

import { TabletAIPanel } from "./tablet-ai-panel";

export interface ChatPanelProjection {
  greeting: string;
  prompts: { id: string; label: string; intent: string }[];
  status: "idle" | "thinking" | "listening" | "drafting";
}

/**
 * `ChatByDevice` — single AI-surface entry-point. Reads the
 * `DeviceSurfaceProfile` and renders the right chrome:
 *
 *   - phone_small + phone_large     → FAB + bottom sheet modal
 *   - tablet_portrait               → inline horizontal strip
 *   - tablet_landscape / laptop     → right dock (collapsed)
 *   - desktop / ultrawide           → right dock (open)
 *
 * The component never owns conversation state; it's a routing
 * shell that hands the projection to the matching visual.
 */
export interface ChatByDeviceProps {
  projection: ChatPanelProjection;
  /** Override for tests / SSR. */
  surface?: DeviceSurfaceProfile;
  /** Override the phone FAB / sheet entirely. */
  phoneSlot?: ReactNode;
  /** Override the tablet portrait strip. */
  tabletInlineSlot?: ReactNode;
  /** Override the right dock. */
  rightDockSlot?: ReactNode;
  className?: string;
}

function PhoneChatSurface({ projection }: { projection: ChatPanelProjection }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        data-testid="phone-chat-fab"
        aria-label={open ? "Close Orovi AI" : "Open Orovi AI"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "fixed bottom-20 right-4 z-40 grid h-14 w-14 place-items-center rounded-full",
          "bg-primary text-primary-foreground shadow-elevation3",
          "transition-transform hover:scale-105 active:scale-95",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        <span aria-hidden className="text-lg">✨</span>
      </button>
      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Orovi AI"
          data-testid="phone-chat-sheet"
          className="fixed inset-x-0 bottom-16 z-40 max-h-[70vh] overflow-y-auto rounded-t-2xl border-t border-border bg-card p-4 shadow-elevation3"
        >
          <p className="text-sm text-foreground">{projection.greeting}</p>
          <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
            Status: <span className="text-success">{projection.status}</span>
          </p>
          <section aria-label="Suggested prompts" className="mt-4 grid gap-2">
            {projection.prompts.map((p) => (
              <button
                key={p.id}
                type="button"
                className="flex items-start gap-3 rounded-lg border border-border bg-background p-3 text-left text-sm transition-colors hover:border-primary/50 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span aria-hidden className="text-primary">✨</span>
                <span className="flex-1 leading-snug text-foreground">{p.label}</span>
              </button>
            ))}
          </section>
        </div>
      ) : null}
    </>
  );
}

function TabletInlineChatStrip({ projection }: { projection: ChatPanelProjection }) {
  return (
    <section
      aria-label="Orovi AI"
      data-testid="chat-inline-strip"
      className="grid gap-2 rounded-xl border border-border bg-card/40 p-4"
    >
      <p className="text-sm text-foreground">{projection.greeting}</p>
      <div className="flex flex-wrap gap-2">
        {projection.prompts.map((p) => (
          <button
            key={p.id}
            type="button"
            className="rounded-full border border-border bg-background px-3 py-1.5 text-xs text-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {p.label}
          </button>
        ))}
      </div>
    </section>
  );
}

export function ChatByDevice({
  projection,
  surface,
  phoneSlot,
  tabletInlineSlot,
  rightDockSlot,
  className,
}: ChatByDeviceProps) {
  const device = useDeviceProfile();
  const s: DeviceSurfaceProfile =
    surface ?? (device.profile === "mobile" ? "phone_large" : device.profile === "tablet" ? "tablet_landscape" : "desktop");

  // Closed-set dispatch — adding a new DeviceSurfaceProfile becomes
  // a compile-time error so the dispatcher stays total.
  switch (s) {
    case "phone_small":
    case "phone_large": {
      return <>{phoneSlot ?? <PhoneChatSurface projection={projection} />}</>;
    }
    case "tablet_portrait": {
      return (
        <>{tabletInlineSlot ?? <TabletInlineChatStrip projection={projection} />}</>
      );
    }
    case "tablet_landscape":
    case "laptop": {
      return (
        <>
          {rightDockSlot ?? (
            <TabletAIPanel
              className={className}
              projection={{ state: "collapsed", ...projection }}
            />
          )}
        </>
      );
    }
    case "desktop":
    case "ultrawide": {
      return (
        <>
          {rightDockSlot ?? (
            <TabletAIPanel
              className={className}
              projection={{ state: "open", ...projection }}
            />
          )}
        </>
      );
    }
    default: {
      const _e: never = s;
      return _e;
    }
  }
}

export default ChatByDevice;
