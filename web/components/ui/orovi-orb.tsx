import { cn } from "@/lib/utils/cn";

/**
 * `<OroviOrb>` — Orovi's signature presence mark.
 *
 * Deliberately *not* a chatbot avatar. It is a small mark that reads as
 * a quiet intelligence sitting inside the operating system: a single
 * teal bloom with three dots hinting at forward motion.
 *
 * Three states: `dormant`, `listening`, `thinking`.
 *
 * Motion follows DESIGN.md §"Orovi's presence": the dormant state
 * floats very slowly (≈4s, `translateY(0) → -4px → 0`) rather than
 * pulsing, and the faster feedback is reserved for the states where the
 * user is actively engaged. Everything is gated on `motion-safe` so
 * reduced-motion users get a completely static orb.
 *
 * Colour comes straight from the design tokens — `--accent` and
 * `--accent-light`. There is no second accent in Orovi, so the orb
 * never introduces violet or blue.
 */
export type OroviOrbState = "dormant" | "listening" | "thinking";

export interface OroviOrbProps {
  state?: OroviOrbState;
  /** Pixel size of the orb. Defaults to 56. */
  size?: number;
  className?: string;
  /** Optional aria-label override. */
  label?: string;
}

export function OroviOrb({
  state = "dormant",
  size = 56,
  className,
  label,
}: OroviOrbProps) {
  const computedLabel =
    label ??
    {
      dormant: "Orovi",
      listening: "Listening",
      thinking: "Thinking",
    }[state];

  return (
    <div
      role="img"
      aria-label={computedLabel}
      className={cn(
        "relative inline-block",
        state === "dormant" && "motion-safe:orovi-presence",
        className,
      )}
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      {/* The living teal bloom behind the mark. */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -inset-3 rounded-full bg-aurora blur-2xl",
          state === "dormant" && "motion-safe:animate-breathe",
          state === "listening" && "motion-safe:animate-pulse",
        )}
      />

      <svg
        viewBox="0 0 64 64"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(
          "relative z-10 h-full w-full",
          state === "thinking" && "motion-safe:animate-orovi-drift",
        )}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="orovi-orb-inner" cx="50%" cy="50%" r="50%">
            <stop offset="0%" style={{ stopColor: "var(--accent-light)", stopOpacity: 0.9 }} />
            <stop offset="60%" style={{ stopColor: "var(--accent)", stopOpacity: 0.5 }} />
            <stop offset="100%" style={{ stopColor: "var(--accent)", stopOpacity: 0.06 }} />
          </radialGradient>
          <linearGradient id="orovi-orb-rim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" style={{ stopColor: "var(--accent)", stopOpacity: 0.85 }} />
            <stop offset="100%" style={{ stopColor: "var(--accent-light)", stopOpacity: 0.35 }} />
          </linearGradient>
        </defs>

        <circle cx="32" cy="32" r="28" fill="url(#orovi-orb-inner)" />
        <circle
          cx="32"
          cy="32"
          r="28"
          fill="none"
          stroke="url(#orovi-orb-rim)"
          strokeWidth="1.5"
          opacity="0.85"
        />

        {/* Three dots — still, then forward motion. */}
        <g style={{ fill: "var(--accent-light)" }} opacity="0.95">
          <circle cx="22" cy="32" r="2.4" opacity="0.7" />
          <circle cx="32" cy="32" r="3.6" />
          <circle cx="42" cy="32" r="2.4" opacity="0.7" />
        </g>

        {state === "listening" ? (
          <g style={{ stroke: "var(--accent)" }} fill="none">
            <circle cx="32" cy="32" r="32" strokeOpacity="0.25" strokeWidth="0.8" />
            <circle cx="32" cy="32" r="38" strokeOpacity="0.12" strokeWidth="0.6" />
          </g>
        ) : null}

        {state === "thinking" ? (
          <path
            d="M14 32 Q32 18 50 32 Q32 46 14 32 Z"
            fill="none"
            style={{ stroke: "var(--accent)" }}
            strokeWidth="1.4"
            strokeOpacity="0.7"
            strokeDasharray="4 6"
          />
        ) : null}
      </svg>
    </div>
  );
}

export const __testables = { detectSupport: undefined };
