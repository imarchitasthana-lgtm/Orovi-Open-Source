import {
  COMMUNICATION_STYLE_DESCRIPTION,
  COMMUNICATION_STYLE_LABEL,
  COMMUNICATION_STYLES,
  PLANNING_STYLE_DESCRIPTION,
  PLANNING_STYLE_LABEL,
  PLANNING_STYLES,
} from "@/lib/memory";
import type { Metadata } from "next";

/**
 * Memory Center — personality.
 *
 * The hub does not yet store a personality row, so this page shows
 * an honest "not set" state plus a full overview of every
 * communication-style and planning-style option. The editable
 * editor ships with the personality backend; no sample style is
 * presented as the user's own.
 */
export const metadata: Metadata = {
  title: "Personality · Orovi",
  description:
    "Decide how Orovi sounds and how it plans with you. Communication style and planning style preferences live with your memory, not with the UI.",
};

export default function MemoryPersonalityPage() {
  return (
    <div className="space-y-6">
      <section
        aria-label="Personality not set"
        className="rounded-xl border border-dashed border-border bg-card/40 p-5"
      >
        <h2 className="text-base font-semibold text-foreground">How Orovi sounds</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          No communication or planning style is stored yet. When you set one, it will live with
          your memory — not with the UI — and follow you across devices.
        </p>
      </section>

      <section aria-label="Communication styles" className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-base font-semibold text-foreground">Communication style</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          A different tone isn't a trick — it's a different surface for the same accuracy. Pick what feels right today.
        </p>
        <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {COMMUNICATION_STYLES.map((style) => (
            <li
              key={style}
              className="rounded-lg border border-border bg-background/40 p-3"
            >
              <p className="font-medium text-foreground">{COMMUNICATION_STYLE_LABEL[style]}</p>
              <p className="mt-1 text-sm text-muted-foreground">{COMMUNICATION_STYLE_DESCRIPTION[style]}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Planning styles" className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-base font-semibold text-foreground">Planning style</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Structure, flexibility, or none of the above. Orovi adapts to your week, not the inverse.
        </p>
        <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {PLANNING_STYLES.map((style) => (
            <li
              key={style}
              className="rounded-lg border border-border bg-background/40 p-3"
            >
              <p className="font-medium text-foreground">{PLANNING_STYLE_LABEL[style]}</p>
              <p className="mt-1 text-sm text-muted-foreground">{PLANNING_STYLE_DESCRIPTION[style]}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
