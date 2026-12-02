"use client";

import { CheckCircle2, PartyPopper, Sparkles } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { InlineError } from "@/components/ui/inline-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { submitWaitlistEmail } from "@/lib/api/waitlist";
import { cn } from "@/lib/utils/cn";

/**
 * `<WaitlistForm>` — pre-launch email capture.
 *
 * Client island for the landing page. Validates the address with the
 * shared Zod schema, shows a busy state while the (mock) API works,
 * then swaps to a confirmation card. Handles three terminal states:
 *
 *   - fresh signup  → "You're on the list"
 *   - repeat email  → "You're already on the list"
 *   - bad input     → inline error, form stays editable
 *
 * A11y follows the form ledger in `docs/frontend/04-components.md`:
 * label bound via `htmlFor`, `aria-invalid` + `aria-describedby` on
 * error, submit disabled while busy, and the success region is an
 * `aria-live` status so screen readers announce the confirmation.
 */
export interface WaitlistFormProps {
  /** Unique id prefix so multiple forms on one page stay addressable. */
  id?: string;
  /** Larger touch targets for hero placement. */
  size?: "default" | "lg";
  /** Compact inline row (input + button) instead of stacked label layout. */
  compact?: boolean;
  className?: string;
}

type FormState = "idle" | "submitting" | "success" | "duplicate";

export function WaitlistForm({
  id = "waitlist-email",
  size = "default",
  compact = false,
  className,
}: WaitlistFormProps) {
  const [email, setEmail] = useState("");
  const [confirmedEmail, setConfirmedEmail] = useState<string | null>(null);
  const [state, setState] = useState<FormState>("idle");
  const [error, setError] = useState<string | null>(null);
  const successRef = useRef<HTMLDivElement>(null);

  const busy = state === "submitting";
  const done = state === "success" || state === "duplicate";

  // Move focus to the confirmation card so keyboard / screen-reader
  // users don't lose their place when the input unmounts (bible §8).
  useEffect(() => {
    if (done) successRef.current?.focus();
  }, [done]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || done) return;
    setError(null);
    setState("submitting");

    const outcome = await submitWaitlistEmail(email);
    if (!outcome.ok) {
      setError(outcome.message);
      setState("idle");
      return;
    }
    setConfirmedEmail(outcome.email);
    setState(outcome.alreadyJoined ? "duplicate" : "success");
  };

  if (done) {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        className={cn(
          "flex items-start gap-3 rounded-xl border border-primary/25 bg-primary/[0.06] p-5",
          "animate-slide-up focus:outline-none",
          className,
        )}
      >
        <CheckCircle2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <div className="space-y-1">
          <p className="font-medium leading-none tracking-tight text-foreground">
            {state === "duplicate" ? "You're already on the list" : "You're on the list"}
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {state === "duplicate"
              ? "We've got your spot saved. We'll be in touch the moment doors open."
              : "Welcome aboard. We'll email you the moment early access opens — no spam, ever."}
          </p>
          {state === "success" ? (
            <p className="flex items-center gap-1.5 pt-1 text-xs font-medium text-primary">
              <PartyPopper aria-hidden="true" className="h-3.5 w-3.5" />
              You&apos;re signed up as {confirmedEmail ?? email}
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  const inputSize = size === "lg" ? "h-12" : "h-11";

  return (
    <Form onSubmit={handleSubmit} busy={busy} className={cn("gap-2", className)}>
      <div className={cn("w-full gap-2", compact ? "flex flex-col sm:flex-row" : "flex flex-col")}>
        <div className="flex-1">
          <Label
            htmlFor={id}
            className={cn("mb-1.5 block text-sm font-medium text-foreground", compact && "sr-only")}
          >
            Email address
          </Label>
          <Input
            id={id}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            spellCheck={false}
            maxLength={254}
            placeholder="you@example.com"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (error) setError(null);
            }}
            disabled={busy}
            className={cn(inputSize, "bg-background")}
          />
        </div>
        <div className={cn(compact ? "sm:shrink-0" : "")}>
          <Button type="submit" size={size} loading={busy} className={cn("w-full sm:w-auto")}>
            <Sparkles aria-hidden="true" />
            Join the waitlist
          </Button>
        </div>
      </div>
      <InlineError message={error} fieldId={id} />
    </Form>
  );
}