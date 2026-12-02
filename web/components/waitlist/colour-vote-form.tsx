"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check, CheckCircle2 } from "lucide-react";

export const colourChoices = [
  {
    id: "charcoal_sage",
    title: "Charcoal & sage",
    detail: "Quiet, grounded, focused.",
    background: "#121716",
    card: "#222B26",
    ink: "#F6F3EC",
    accent: "#BFD8BA",
  },
  {
    id: "ivory_forest",
    title: "Ivory & forest",
    detail: "Warm, open, easygoing.",
    background: "#F3F0E7",
    card: "#E7E8DD",
    ink: "#232C26",
    accent: "#345744",
  },
  {
    id: "midnight_lavender",
    title: "Midnight & lavender",
    detail: "Soft colour, a fresh perspective.",
    background: "#171827",
    card: "#282A40",
    ink: "#F4F2FC",
    accent: "#C4B5FD",
  },
] as const;

export function ColourVoteForm({ initialEmail = "" }: { initialEmail?: string }) {
  const [choice, setChoice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ duplicate: boolean; recorded: boolean } | null>(null);
  const submitting = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const fields = new FormData(event.currentTarget);
    if (!choice) {
      setError("Choose a colour combination to vote for.");
      return;
    }
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(fields.get("name")).trim(),
          email: String(fields.get("email")).trim().toLowerCase(),
          preferred_theme: choice,
          website: fields.get("website"),
        }),
      });
      const data = await response.json();
      if (!response.ok || data.ok !== true) {
        setError(
          data.message ||
            (response.status === 429
              ? "Too many attempts. Please try again later."
              : "We couldn’t save your signup. Please try again."),
        );
        return;
      }
      setResult({
        duplicate: data.alreadyRegistered === true,
        recorded: data.voteRecorded === true,
      });
    } catch {
      setError("We couldn’t reach Orovi. Your vote hasn’t been saved. Please try again.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (result)
    return (
      <div role="status" className="rounded-2xl border border-border bg-card p-8 text-center">
        <CheckCircle2 className="mx-auto mb-4 text-primary" size={32} aria-hidden="true" />
        <h2 className="landing-headline text-3xl">
          {result.duplicate ? "You’re already on the list." : "You’re on the list."}
        </h2>
        <p className="mt-4 text-sm leading-7 text-muted-foreground">
          {result.recorded
            ? "Your colour vote is saved. Thanks for helping shape Orovi."
            : "Your earlier colour vote is kept. Each email gets one vote."}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          We’ll use your email for the early-access information you requested.
        </p>
        <Link href="/" className="landing-button mt-6 px-5 py-3">
          Back to Orovi <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    );

  return (
    <form onSubmit={submit} className="space-y-8">
      <fieldset disabled={busy}>
        <legend className="mb-4 text-sm font-medium">
          Which colours would you like to see in the app?
        </legend>
        <div className="grid gap-4 sm:grid-cols-3">
          {colourChoices.map((palette) => (
            <label key={palette.id} className="relative block cursor-pointer">
              <input
                className="peer sr-only"
                type="radio"
                name="colour"
                value={palette.id}
                checked={choice === palette.id}
                onChange={() => setChoice(palette.id)}
                required
              />
              <div className="rounded-2xl border-2 border-border p-3 peer-checked:border-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-primary">
                <div
                  className="rounded-xl p-4"
                  style={{ backgroundColor: palette.background, color: palette.ink }}
                  aria-hidden="true"
                >
                  <div className="mb-4 flex items-center justify-between text-[10px]">
                    <span>Orovi / Today</span>
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: palette.accent }}
                    />
                  </div>
                  <p className="mb-3 text-sm font-medium">A clearer day.</p>
                  <div
                    className="rounded-lg p-3 text-[10px]"
                    style={{ backgroundColor: palette.card }}
                  >
                    <span className="flex items-center gap-2">
                      <Check size={12} style={{ color: palette.accent }} /> One thing that matters
                    </span>
                    <div
                      className="mt-3 h-1.5 w-3/4 rounded-full opacity-40"
                      style={{ backgroundColor: palette.ink }}
                    />
                    <div
                      className="mt-2 h-1.5 w-1/2 rounded-full opacity-20"
                      style={{ backgroundColor: palette.ink }}
                    />
                  </div>
                  <div
                    className="mt-3 rounded-md px-3 py-2 text-center text-[10px] font-semibold"
                    style={{ backgroundColor: palette.accent, color: palette.background }}
                  >
                    Make room for today
                  </div>
                </div>
                <p className="mt-3 text-sm font-semibold">{palette.title}</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{palette.detail}</p>
                <p className="mt-3 text-xs text-primary">
                  {choice === palette.id ? "Selected ✓" : "Choose this palette"}
                </p>
              </div>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">
          Your name
          <input
            name="name"
            autoComplete="name"
            required
            maxLength={80}
            disabled={busy}
            className="mt-2 block w-full rounded-lg border border-border bg-background px-4 py-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          />
        </label>
        <label className="text-sm font-medium">
          Email address
          <input
            name="email"
            defaultValue={initialEmail}
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            disabled={busy}
            className="mt-2 block w-full rounded-lg border border-border bg-background px-4 py-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          />
        </label>
      </div>
      <div hidden aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <p className="max-w-sm text-xs leading-6 text-muted-foreground">
          One vote per email. Your name and email are not shown publicly. Joining requests
          early-access emails from Orovi. To stop emails or request removal, contact
          orovilife@gmail.com. Read our{" "}
          <Link href="/privacy-policy" className="underline underline-offset-4">
            privacy policy
          </Link>
          .
        </p>
        <button
          disabled={busy}
          className="landing-button shrink-0 px-6 py-3.5 disabled:opacity-60"
          type="submit"
        >
          {busy ? "Saving your vote…" : "Join & cast my vote"}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
