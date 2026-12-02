"use client";

import { useId } from "react";

import { cn } from "@/lib/utils/cn";
import { summarizePrivacyPolicy } from "@/lib/voice/privacy";
import type { VoicePrivacyPreferences } from "@/lib/voice/types";

export interface VoicePrivacyCardProps {
  prefs: VoicePrivacyPreferences;
  onChange: (next: Partial<VoicePrivacyPreferences>) => void;
  className?: string;
}

/**
 * VoicePrivacyCard — voice data controls. Surfaces three closed-set
 * toggles: store transcripts (boolean), prefer local (boolean),
 * retention window (15/30/60/0 days). The friendly summary copy at
 * the bottom updates from `summarizePrivacyPolicy` so the user
 * always sees a one-line description of what they've configured.
 */
export function VoicePrivacyCard({
  prefs,
  onChange,
  className,
}: VoicePrivacyCardProps) {
  const storeId = useId();
  const localId = useId();
  const retentionId = useId();

  return (
    <section
      aria-label="Voice privacy"
      data-testid="voice-privacy-card"
      className={cn(
        "flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm",
        className,
      )}
    >
      <header className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Voice privacy
        </p>
        <h3 className="text-base font-medium text-foreground">
          How your voice data is handled
        </h3>
      </header>

      <div className="grid gap-3">
        <ToggleRow
          id={storeId}
          label="Store transcripts in history"
          description="Disable to drop the transcript the moment the action commits."
          checked={prefs.storeTranscripts}
          onChange={(checked) => onChange({ storeTranscripts: checked })}
        />
        <ToggleRow
          id={localId}
          label="Prefer local speech recognition"
          description="Use on-device speech recognition when the browser supports it."
          checked={prefs.preferLocal}
          onChange={(checked) => onChange({ preferLocal: checked })}
        />
        <div className="flex flex-col gap-1 rounded-xl border border-border/60 bg-background/40 p-3">
          <label
            htmlFor={retentionId}
            className="text-sm font-medium text-foreground"
          >
            Retention window
          </label>
          <p className="text-xs text-muted-foreground">
            How long history entries are kept before pruning.
          </p>
          <select
            id={retentionId}
            value={String(prefs.retentionDays)}
            onChange={(event) =>
              onChange({ retentionDays: Number(event.target.value) })
            }
            className="mt-1 h-9 rounded-md border border-border bg-card px-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="7">7 days</option>
            <option value="15">15 days</option>
            <option value="30">30 days (default)</option>
            <option value="60">60 days</option>
            <option value="0">Forever</option>
          </select>
        </div>
      </div>

      <p className="rounded-lg border border-border/60 bg-background/40 p-3 text-xs text-muted-foreground">
        {summarizePrivacyPolicy(prefs)}
      </p>
    </section>
  );
}

function ToggleRow({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-border/60 bg-background/40 p-3">
      <div className="flex-1 space-y-0.5">
        <label
          htmlFor={id}
          className="text-sm font-medium text-foreground"
        >
          {label}
        </label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 h-4 w-4 rounded border-border text-primary accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
    </div>
  );
}
