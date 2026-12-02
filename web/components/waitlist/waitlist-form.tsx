"use client";

import { ArrowRight, Check, CheckCircle2, Copy, Gift, Link2, Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { waitlist } from "@/config/waitlist";
import { useWaitlistCount } from "@/hooks/use-waitlist";

type Status = "idle" | "busy" | "done" | "error";

interface JoinCard {
  code: string;
  position: number;
  premiumCode: string;
  premiumMonths: number;
}

/**
 * Waitlist email capture + referral + Premium gift.
 *
 * Reads a `?ref=CODE` from the URL (someone's shared invite link),
 * posts to `/api/waitlist`, and on success swaps to a share card: the
 * early-signup 1-month Premium pass code, your position on the list,
 * and your own invite link with a copy button.
 */
export function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [card, setCard] = useState<JoinCard | null>(null);
  const ref = useRef<string | null>(null);

  // Quiet "N already on the list" line under the form (polls once a minute).
  const { data: countData } = useWaitlistCount();
  const count = countData?.count ?? 0;

  useEffect(() => {
    ref.current = new URLSearchParams(window.location.search).get("ref");
  }, []);

  const onSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (status === "busy" || status === "done") return;

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError(waitlist.invalidError);
        return;
      }

      setStatus("busy");
      setError(null);
      try {
            const res = await fetch("/api/waitlist", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              // Honeypot stays empty for real browsers.
              body: JSON.stringify({ email, ref: ref.current, website: "" }),
            });
            const body: unknown = await res.json();
            if (!res.ok) throw new Error("request_failed");

            const data = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
            // Handle both old and new response formats
            const alreadyJoined = data.alreadyRegistered === true || data.alreadyJoined === true || data.already_exists === true;
            setCard({
              code: typeof data.code === "string" ? data.code : "",
              position: typeof data.position === "number" ? data.position : 0,
              premiumCode: typeof data.premiumCode === "string" ? data.premiumCode : "",
              premiumMonths: typeof data.premiumMonths === "number" ? data.premiumMonths : 0,
            });
            if (alreadyJoined) {
              setStatus("done"); // still show the success card with position
            } else {
              setStatus("done");
            }
          } catch {
        setStatus("error");
        setError(waitlist.errorRetry);
      }
    },
    [email, status],
  );

  if (status === "done") {
    return (
      <div
        role="status"
        className="flex w-full flex-col items-center gap-3 rounded-2xl border border-primary/25 bg-primary/5 px-6 py-6 text-center"
      >
        <CheckCircle2 className="size-9 text-primary" aria-hidden="true" />
        {card && card.position > 0 ? (
          <p className="text-lg font-semibold text-foreground">
            {waitlist.successTitle}{" "}
            <span className="whitespace-nowrap text-primary">
              {waitlist.positionLabel} #{card.position}
            </span>
          </p>
        ) : (
          <p className="text-lg font-semibold text-foreground">{waitlist.successTitle}</p>
        )}
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{waitlist.successBody}</p>

        {card && card.premiumMonths > 0 && card.premiumCode ? (
          <PremiumGift code={card.premiumCode} months={card.premiumMonths} />
        ) : null}
        {card?.code ? <ShareLink card={card} /> : null}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="w-full" aria-label={waitlist.titleKicker}>
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
        defaultValue=""
      />
      <div className="flex w-full flex-col gap-2.5 sm:flex-row">
        <div className="relative w-full">
          <Input
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-label={waitlist.formLabel}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError(null);
            }}
            aria-invalid={status === "error" || Boolean(error) || undefined}
            aria-describedby={error ? "waitlist-error" : undefined}
            className="h-14 rounded-xl bg-background/70 text-base shadow-elevation1 backdrop-blur"
            required
          />
        </div>
        <Button
          type="submit"
          size="lg"
          className="h-14 shrink-0 rounded-xl px-6"
          disabled={status === "busy"}
        >
          {status === "busy" ? (
            <>
              <Loader2 aria-hidden="true" className="animate-spin" />
              {waitlist.ctaBusy}
            </>
          ) : (
            <>
              {waitlist.cta}
              <ArrowRight aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
      {error ? (
        <p id="waitlist-error" role="alert" className="mt-2 text-left text-sm text-red-400">
          {error}
        </p>
      ) : null}
      {count > 0 ? (
        <p aria-live="polite" className="mt-5 text-center text-sm text-muted-foreground">
          <span className="font-semibold tabular-nums text-foreground/80">
            {count.toLocaleString("en-US")}
          </span>{" "}
          {waitlist.onTheListLabel}
        </p>
      ) : null}
    </form>
  );
}

/** The early-signup Premium pass: code + copy button. */
function PremiumGift({ code, months }: { code: string; months: number }) {
  return (
    <div className="w-full max-w-sm space-y-2 text-left">
      <p className="flex items-center justify-center gap-1.5 text-2xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
        <Gift aria-hidden="true" className="size-3.5 text-primary" />
        {waitlist.premiumLabel} · {months} month{months > 1 ? "s" : ""}
      </p>
      <div className="flex items-stretch justify-center gap-2">
        <code className="flex h-12 min-w-0 items-center rounded-xl border border-primary/25 bg-primary/10 px-4 font-mono text-sm font-semibold tracking-wider text-primary">
          {code}
        </code>
        <CopyButton value={code} label={waitlist.premiumCopyLabel} />
      </div>
      <p className="text-center text-xs text-muted-foreground/80">{waitlist.premiumHint}</p>
    </div>
  );
}

/** The post-signup invite link row: URL + copy button. */
function ShareLink({ card }: { card: JoinCard }) {
  const url = `${window.location.origin}/waitlist?ref=${card.code}`;

  return (
    <div className="w-full max-w-sm space-y-2 text-left">
      <p className="flex items-center justify-center gap-1.5 text-2xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
        <Link2 aria-hidden="true" className="size-3.5 text-primary" />
        {waitlist.shareLabel}
      </p>
      <div className="flex items-stretch justify-center gap-2">
        <code
          aria-label={url}
          title={url}
          className="flex h-12 min-w-0 flex-1 items-center truncate rounded-xl border border-white/10 bg-background/70 px-4 font-mono text-sm text-foreground/90 backdrop-blur"
        >
          {url}
        </code>
        <CopyButton value={url} label={waitlist.copyLink} />
      </div>
      <p className="text-center text-xs text-muted-foreground/80">{waitlist.shareHint}</p>
    </div>
  );
}

/** Copy-to-clipboard button with fallback for insecure contexts. */
function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard API unavailable (insecure context) — fall back to a
      // hidden textarea so copy still works.
      const el = document.createElement("textarea");
      el.value = value;
      el.setAttribute("readonly", "");
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }, [value]);

  return (
    <Button
      type="button"
      variant="outline"
      onClick={copy}
      className="h-12 shrink-0 gap-2 rounded-xl px-4 text-sm"
    >
      {copied ? (
        <>
          <Check aria-hidden="true" className="size-4 text-primary" />
          {waitlist.copied}
        </>
      ) : (
        <>
          <Copy aria-hidden="true" className="size-4" />
          {label}
        </>
      )}
    </Button>
  );
}