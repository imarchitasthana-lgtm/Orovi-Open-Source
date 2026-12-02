/**
 * Waitlist landing copy.
 *
 * Single source of truth for the public waitlist page at `/waitlist`.
 * Kept separate from `config/site.ts` so the pre-launch surface can
 * evolve without touching the in-app brand metadata.
 */

export const waitlist = {
  titleKicker: "Early access",
  headline: "A calmer way to move forward.",
  subhead: "Join the Orovi waitlist for early access to your private AI workspace.",
  formLabel: "Email address",
  cta: "Sign up now",
  ctaBusy: "Signing up…",
  successTitle: "You're on the list!",
  successBody: "Here's your 1-month Premium pass — and your invite link to move up the list.",
  positionLabel: "Position",
  premiumLabel: "Your 1-month Premium pass",
  premiumHint: "Keep this code safe — we'll email redemption steps at launch.",
  premiumCopyLabel: "Copy code",
  shareLabel: "Your invite link",
  shareHint: "Share it anywhere — Instagram, X, Discord, group chats.",
  copyLink: "Copy link",
  copied: "Copied",
  onTheListLabel: "already on the list",
  errorRetry: "Something went wrong. Please try again.",
  invalidError: "Enter a valid email address.",
} as const;