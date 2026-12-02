"use client";

import type { LucideIcon } from "lucide-react";
import { Brain, FileText, ListTodo, Wrench, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export interface ChatContextPanelProps {
  className?: string;
}

interface PlaceholderSectionProps {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
}

function PlaceholderSection({ icon: Icon, title, children }: PlaceholderSectionProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        <Icon className="h-4 w-4" aria-hidden="true" />
        {title}
      </div>
      <div className="rounded-md border border-dashed border-border bg-card/50 p-3 text-sm text-muted-foreground">
        {children}
      </div>
    </div>
  );
}

/**
 * `<ChatContextPanel>` — context inspector, now on demand.
 *
 * The backend does not yet send per-message context in the wire
 * protocol, so a permanently docked panel was dead weight: on
 * tablets it stole ~300px of conversation width to show four empty
 * placeholders. The same content now lives in a floating "Context"
 * popover that is hidden by default on every device.
 */
export function ChatContextPanel({ className }: ChatContextPanelProps) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <div
        className={cn(
          "pointer-events-none fixed inset-x-0 bottom-24 z-30 flex justify-end px-3 md:bottom-6",
          className,
        )}
      >
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="pointer-events-auto gap-1.5 rounded-full bg-card shadow-elevation2"
          onClick={() => setOpen(true)}
          aria-expanded={false}
        >
          <Brain aria-hidden="true" className="h-3.5 w-3.5 text-primary" />
          Context
        </Button>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "fixed inset-x-3 bottom-24 z-30 md:inset-x-auto md:right-4 md:bottom-6 md:w-72",
        className,
      )}
    >
      <aside
        aria-label="Context inspector"
        className="rounded-xl border border-border bg-card p-4 shadow-elevation3"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">Context</h3>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            iconLabel="Close context"
            onClick={() => setOpen(false)}
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </Button>
        </div>
        <div className="mt-4 space-y-5">
          <PlaceholderSection icon={Brain} title="Memories">
            No memories referenced for the current message.
          </PlaceholderSection>
          <PlaceholderSection icon={ListTodo} title="Tasks">
            No tasks referenced for the current message.
          </PlaceholderSection>
          <PlaceholderSection icon={FileText} title="Journal">
            No journal entries referenced for the current message.
          </PlaceholderSection>
          <PlaceholderSection icon={Wrench} title="Tools">
            No tools executed for the current message.
          </PlaceholderSection>
        </div>
      </aside>
    </div>
  );
}
