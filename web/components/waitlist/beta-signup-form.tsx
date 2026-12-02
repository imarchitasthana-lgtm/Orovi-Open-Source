"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { betaSource } from "@/lib/marketing/beta-source";
import { ColourVoteForm } from "./colour-vote-form";

function record(event: "view" | "submit" | "success" | "duplicate" | "error") {
  try {
    const source = betaSource(window.location.search, document.referrer);
    void fetch("/api/beta-events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, source }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* Diagnostics must never block signup. */
  }
}

export function BetaSignupForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [joined, setJoined] = useState(false);
  const [duplicate, setDuplicate] = useState(false);
  const [voting, setVoting] = useState(false);
  const submitting = useRef(false);
  const viewed = useRef(false);
  useEffect(() => {
    if (!viewed.current) {
      viewed.current = true;
      record("view");
    }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    record("submit");
    setError("");
    try {
      const referral = new URLSearchParams(window.location.search).get("ref");
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          website: "",
          ...(referral ? { ref: referral } : {}),
        }),
        signal: AbortSignal.timeout(20_000),
      });
      const data = await response.json();
      if (!response.ok || data.ok !== true) {
        record("error");
        setError(
          data.message ||
            (response.status === 429
              ? "Too many attempts. Please try again later."
              : "We couldn’t save your signup. Please try again."),
        );
        return;
      }
      record(data.alreadyRegistered === true ? "duplicate" : "success");
      setDuplicate(data.alreadyRegistered === true);
      setJoined(true);
    } catch {
      record("error");
      setError("We couldn’t confirm your signup. Your email is still here—please try again.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (joined)
    return (
      <div className="space-y-5">
        <div role="status" className="rounded-2xl border border-primary/30 bg-primary/5 p-6">
          <CheckCircle2 className="mb-3 text-primary" aria-hidden="true" />
          <h2 className="text-2xl font-semibold">
            {duplicate ? "You’re already on the beta list." : "You’re on the beta list."}
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Your email is saved. We’ll send the beta updates you requested. No password or payment
            is needed to join the list.
          </p>
          <Link
            href="/signup"
            className="mt-4 inline-block text-sm text-primary underline underline-offset-4"
          >
            Want to try the current beta? Create an account
          </Link>
        </div>
        {voting ? (
          <ColourVoteForm initialEmail={email.trim().toLowerCase()} />
        ) : (
          <button
            type="button"
            onClick={() => setVoting(true)}
            className="text-sm text-primary underline underline-offset-4"
          >
            Help choose Orovi’s colours (optional)
          </button>
        )}
      </div>
    );

  return (
    <form onSubmit={submit} aria-label="Join the Orovi beta list" className="space-y-3">
      <label htmlFor="beta-email" className="block text-sm font-medium">
        Email address
      </label>
      <input
        id="beta-email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        maxLength={254}
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          setError("");
        }}
        disabled={busy}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "beta-error beta-privacy" : "beta-privacy"}
        placeholder="you@example.com"
        className="block w-full rounded-lg border border-border bg-background px-4 py-3 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      />
      {error && (
        <p id="beta-error" role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="landing-button w-full px-5 py-3.5 disabled:opacity-60"
      >
        {busy ? "Saving your email…" : "Join the beta list"}
        <ArrowRight size={17} aria-hidden="true" />
      </button>
      <p className="text-xs text-muted-foreground">Just your email. No password. No card.</p>
      <p id="beta-privacy" className="text-xs leading-5 text-muted-foreground">
        Joining requests beta updates from Orovi. To stop emails or request removal, contact
        orovilife@gmail.com.{" "}
        <Link href="/privacy-policy" className="underline underline-offset-4">
          Privacy policy
        </Link>
        .
      </p>
    </form>
  );
}
