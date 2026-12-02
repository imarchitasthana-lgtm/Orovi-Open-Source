import { Shield } from "lucide-react";

import { cn } from "@/lib/utils/cn";

import {
  PRIVACY_MODE_BODY,
  PRIVACY_MODE_LABEL,
  type PrivacyMode,
} from "@/lib/memory";

/**
 * Memory controls card — privacy mode preset radios.
 *
 * The available `PrivacyMode` values are rendered as mute-exclusive
 * radio cards. The user picks one and the dashboard updates the
 * `PrivacyPreferences.privacy_mode` field via the upstream hub.
 * Cards use distinct iconography + body text so they can never
 * be confused by colour-alone users.
 *
 * The card carries ZERO defaults of its own — the caller passes
 * the current `PrivacyMode` and `onSelect` handler. This keeps
 * the surface a thin view over the upstream contract.
 */
export const PRIVACY_MODE_ORDER: PrivacyMode[] = [
  "standard",
  "private",
  "memory_disabled",
];

export function MemoryControlsCard({
  current,
  onSelect,
  className,
}: {
  current: PrivacyMode;
  onSelect?: (next: PrivacyMode) => void;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "rounded-xl border border-border bg-card p-5 shadow-sm",
        className,
      )}
      aria-label="Privacy mode"
    >
      <header className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary"
        >
          <Shield className="h-4 w-4" />
        </span>
        <div>
          <h3 className="font-medium leading-tight text-foreground">Privacy mode</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Pick the preset that matches how Orovi should treat your memory right now.
          </p>
        </div>
      </header>

      <fieldset className="mt-4 space-y-2">
        <legend className="sr-only">Privacy mode</legend>
        {PRIVACY_MODE_ORDER.map((mode) => {
          const selected = mode === current;
          return (
            <label
              key={mode}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
                "motion-safe:hover:border-primary/40",
                selected ? "border-primary bg-primary/10 ring-1 ring-primary/30" : "border-border bg-background/40",
              )}
            >
              <input
                type="radio"
                name="orovi-privacy-mode"
                value={mode}
                checked={selected}
                onChange={() => onSelect?.(mode)}
                className="mt-1 h-3.5 w-3.5 accent-primary"
              />
              <div className="flex-1">
                <p className="font-medium text-foreground">{PRIVACY_MODE_LABEL[mode]}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{PRIVACY_MODE_BODY[mode]}</p>
              </div>
            </label>
          );
        })}
      </fieldset>
    </article>
  );
}
