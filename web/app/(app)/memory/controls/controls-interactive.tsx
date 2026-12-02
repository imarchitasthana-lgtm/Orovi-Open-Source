"use client";

import { useState } from "react";
import { Shield } from "lucide-react";

import { Button } from "@/components/ui/button";
import { MemoryControlsCard } from "@/components/memory";
import {
  PRIVACY_MODE_BODY,
  PRIVACY_MODE_LABEL,
  type PrivacyMode,
} from "@/lib/memory";

/**
 * Client shell for `/memory/controls`.
 *
 * Owns the privacy-mode selection state and renders the controls that
 * depend on it. Keeping the render-prop boundary inside the client
 * component avoids passing functions from a Server Component.
 */
export function MemoryControlsInteractive({
  initialMode,
}: {
  initialMode: PrivacyMode;
}) {
  const [current, setCurrent] = useState<PrivacyMode>(initialMode);

  return (
    <div className="space-y-6">
      <MemoryControlsCard current={current} onSelect={setCurrent} />

      <section
        aria-label="Memory actions"
        className="rounded-xl border border-border bg-card p-5 shadow-sm"
      >
        <header className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary"
          >
            <Shield className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-foreground">Memory actions</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Take a bigger step — export, clear, or take direct control of what Orovi is allowed to do right now.
            </p>
          </div>
        </header>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <article className="rounded-lg border border-border bg-background/40 p-4">
            <h3 className="font-medium text-foreground">Export your memory</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Download every memory Orovi has. JSON format, ready for any other tool.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-3">
              <a href="/settings/data-ownership">Open export</a>
            </Button>
          </article>
          <article className="rounded-lg border border-border bg-background/40 p-4">
            <h3 className="font-medium text-foreground">Clear every memory</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Forget everything. Orovi will start fresh on your next journal entry.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-3">
              <a href="/settings/trust">Open memory controls (admin)</a>
            </Button>
          </article>
        </div>

        <p className="mt-4 text-xs text-muted-foreground">
          Currently set to: <span className="text-foreground">{PRIVACY_MODE_LABEL[current]}</span>.
          {" "}{PRIVACY_MODE_BODY[current]}
        </p>
      </section>
    </div>
  );
}
