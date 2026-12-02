/**
 * Orovi — Trust Center empty-state copy.
 *
 * Co-located with `derive-empty-state.ts` so the picker, tests, and
 * fixtures always land on the same wording. Headlines are short and
 * non-judgmental; CTA destinations route to respectful next steps.
 */

import type { TrustEmptyState } from "./types";

export const TRUST_EMPTY_HYDRATION_PENDING: TrustEmptyState = {
  variant: "hydration_pending",
  eyebrow: "Loading",
  headline: "Gathering your data map.",
  body: "Orovi is reading your storage to summarise what it knows. This never takes more than a moment.",
  cta_label: "Read privacy policy",
  cta_href: "/docs/privacy",
};

export const TRUST_EMPTY_FIRST_SIGNIN: TrustEmptyState = {
  variant: "first_signin",
  eyebrow: "Welcome",
  headline: "Your Trust Center is quiet.",
  body: "Orovi has nothing yet — and that's the safest possible place to start. When data arrives, you'll see exactly what it is and where it lives.",
  cta_label: "Browse templates",
  cta_href: "/onboarding",
};

export const TRUST_EMPTY_LOCKSTEP_VIEW: TrustEmptyState = {
  variant: "lockstep_view",
  eyebrow: "Up to date",
  headline: "Everything is in sync.",
  body: "Orovi's local and encrypted cloud copies are aligned. No pending writes, no surprises.",
  cta_label: "View sync log",
  cta_href: "/privacy/security",
};

export const TRUST_EMPTY_MEMORY_FULL: TrustEmptyState = {
  variant: "memory_full",
  eyebrow: "Memory full",
  headline: "You've reached the memory visibility cap.",
  body: "Orovi is still learning — but the visible memory list is at its limit. Prune a few entries to keep things calm.",
  cta_label: "Tidy memory",
  cta_href: "/privacy/memory",
};

export const TRUST_EMPTY_DANGER_ZONE_EXITED: TrustEmptyState = {
  variant: "danger_zone_exited",
  eyebrow: "Safely exited",
  headline: "You stepped out of the danger zone.",
  body: "Nothing was deleted. Your data is exactly where you left it. Come back any time — actions here never run on a timer.",
  cta_label: "Return to Trust Center",
  cta_href: "/privacy",
};
