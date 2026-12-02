/**
 * Onboarding copy bank.
 *
 * Every user-facing string the flow renders lives here so prose is
 * edited in one place and so the design can swap copy without
 * touching components. Grouped by step; named keys describe the
 * reading slot.
 *
 * Tone: confident, calm, intelligent. Never "Welcome to Orovi
 * where you can..." — always "Orovi will help you...".
 */

import type { Challenge, Interest } from "./types";

export const SITE_NAME = "Orovi";

export const welcomeCopy = {
  eyebrow: "Your AI operating system for life",
  title: "Make space for the life you're building.",
  subtitle:
    "Orovi organizes, remembers, and focuses you — so you can spend more time on what actually matters.",
  cta: "Start your dashboard",
  secondaryCta: "I already have an account",
} as const;

export const stepCopy = {
  interests: {
    title: "Where should Orovi help you?",
    subtitle:
      "Pick the areas of your life where you want real progress. You can change any of this later.",
    empty:
      "Select at least one to personalise your dashboard. Skipping is fine — Orovi will adapt as you go.",
    ctaPrimary: "Continue",
    ctaSecondary: "I'll skip this",
  },
  challenge: {
    title: "What's hardest right now?",
    subtitle:
      "Pick the one barrier that costs you the most energy. Orovi will quietly optimize for it.",
    empty: "Pick what costs you the most energy today.",
    ctaPrimary: "Continue",
    ctaSecondary: "I'm not sure yet",
  },
  trust: {
    title: "A few things Orovi believes.",
    subtitle:
      "These aren't features. They're principles — and you can change any of them in Settings → Trust & Privacy.",
    ctaPrimary: "I trust this. Continue.",
    ctaSecondary: "Tell me more",
  },
  import: {
    title: "Bring your existing data with you.",
    subtitle:
      "Orovi can import calendars, tasks, notes, and reading lists from the apps you already use. Skip this — your dashboard will be just as useful without it.",
    ctaPrimary: "Skip import",
    ctaSecondary: "Import now",
    note: "Imports run locally first; nothing leaves your device until you sign in.",
  },
  goal: {
    title: "What's one goal worth pursuing this season?",
    subtitle:
      "One meaningful goal is enough. Orovi will break it into next steps once you're ready.",
    empty: "Add a short sentence describing the goal you want to chase.",
    ctaPrimary: "Continue",
    ctaSecondary: "Skip for now",
  },
  task: {
    title: "What's one thing worth doing today?",
    subtitle:
      "Pick one priority. Orovi will surface it at the moment that matters — and quietly step aside the rest of the time.",
    empty: "Add one short task. Two words is enough.",
    ctaPrimary: "Make this my priority",
    ctaSecondary: "Skip for now",
  },
  overview: {
    title: "Here's how Orovi will show up for you.",
    subtitle:
      "Based on what you've shared. Every recommendation explains itself — and you can change any of it later.",
    sourcesTitle: "Why this overview",
    ctaPrimary: "Take me to the dashboard",
  },
  complete: {
    title: "Orovi is ready.",
    subtitle:
      "Your dashboard is being prepared. It won't take more than a moment.",
  },
} as const;

export const interestsCopy: Record<Interest, string> = {
  school: "School",
  work: "Work",
  business: "Business",
  health: "Health",
  personal_life: "Personal life",
  learning: "Learning",
  creative_projects: "Creative projects",
};

export const interestsDescriptions: Record<Interest, string> = {
  school: "Coursework, deadlines, exams, focus blocks",
  work: "Deep work, meetings, deliverable cadence",
  business: "Customers, releases, decision log",
  health: "Habits, training, recovery rituals",
  personal_life: "Relationships, finance, life admin",
  learning: "Reading list, study, memory",
  creative_projects: "Outlining, drafting, shipping",
};

export const challengesCopy: Record<Challenge, string> = {
  staying_organized: "Staying organized",
  remembering_things: "Remembering things",
  managing_tasks: "Managing tasks",
  focusing: "Focusing deeply",
  planning: "Planning my week",
  balancing_everything: "Balancing everything",
  learning_faster: "Learning faster",
};

export const challengesDescriptions: Record<Challenge, string> = {
  staying_organized: "Everything has a clear home and next step.",
  remembering_things: "Notes return when the context returns.",
  managing_tasks: "The right task surfaces at the right time.",
  focusing: "One meaningful thing at a time.",
  planning: "Stop re-planning. Start doing.",
  balancing_everything: "Competing priorities sequenced, not stacked.",
  learning_faster: "What you read stitches itself into memory.",
};

export const goalSuggestions: readonly string[] = [
  "Improve my grades this semester",
  "Ship the business I'm building",
  "Read 12 books this year",
  "Stay consistent with my training",
  "Launch a creative project",
  "Stay organized at work",
];

export const taskSuggestions: readonly string[] = [
  "Outline the next chapter",
  "Send the email I've been postponing",
  "Plan the week ahead",
  "Walk for thirty minutes",
  "Read ten pages",
];

export const trustPrinciples: ReadonlyArray<{
  eyebrow: string;
  title: string;
  body: string;
}> = [
  {
    eyebrow: "Your data",
    title: "Your data belongs to you.",
    body: "Orovi stores your journals, tasks, and notes in your own vault. Nothing trains a model on what you've written unless you opt in.",
  },
  {
    eyebrow: "Recommendations",
    title: "Orovi explains its recommendations.",
    body: "Every nudge cites the signal it noticed — a missed journal streak, an upcoming deadline, a focus session you scheduled. You can see the reasoning, not just the outcome.",
  },
  {
    eyebrow: "Silence",
    title: "Orovi stays quiet when it should.",
    body: "Notifications are off by default. Orovi only speaks when there's a clear reason — and it always respects quiet hours.",
  },
];