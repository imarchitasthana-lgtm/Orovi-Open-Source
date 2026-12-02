"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowUpRight, Check, MessageSquare } from "lucide-react";

import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { refreshSession, SupabaseAuthError } from "@/lib/api/auth";
import { clearToken, readSupabaseSession, writeSupabaseSession } from "@/lib/auth/session";

type GateState =
  | { kind: "loading" }
  | { kind: "ready"; accountId: string }
  | { kind: "error"; message: string; signIn: boolean };

async function currentSession(signal?: AbortSignal) {
  let session = readSupabaseSession();
  if (!session) return null;
  if (session.expires_at <= Math.floor(Date.now() / 1000) + 30) {
    const tokens = await refreshSession(session.refresh_token, { signal });
    if (signal?.aborted) return null;
    session = {
      version: 1, access_token: tokens.access_token, refresh_token: tokens.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + tokens.expires_in, user: tokens.user,
    };
    writeSupabaseSession(session);
  }
  return session;
}

export function FeedbackLabClient() {
  const router = useRouter();
  const { principal, validating, ready: authReady, signOut } = useAuth();
  const [state, setState] = useState<GateState>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const userId = readSupabaseSession()?.user.id;

  useEffect(() => {
    if (!authReady || validating) return;
    const controller = new AbortController();
    setState({ kind: "loading" });
    void (async () => {
      try {
        const session = await currentSession(controller.signal);
        if (controller.signal.aborted) return;
        if (!session) {
          if (!principal) router.replace("/login?next=/feedback-lab");
          setState({ kind: "error", message: "Sign in to your Orovi account to send feedback.", signIn: true });
          return;
        }
        const response = await fetch("/api/feedback-lab", {
          headers: { Authorization: "Bearer " + session.access_token },
          cache: "no-store", signal: controller.signal,
        });
        const payload = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok) {
          setState({ kind: "error", message: payload.error || "Could not verify your account. Please retry.",
            signIn: response.status === 401 || response.status === 403 });
          return;
        }
        if (typeof payload.accountId !== "string") throw new Error("Invalid account response");
        setState({ kind: "ready", accountId: payload.accountId });
      } catch (error) {
        if (controller.signal.aborted) return;
        const signIn = error instanceof SupabaseAuthError && [400, 401, 403].includes(error.status);
        setState({ kind: "error", message: signIn ? "Your session has expired. Sign in again." : "Could not verify your account. Please retry.", signIn });
      }
    })();
    return () => controller.abort();
  }, [userId, authReady, validating, attempt, router, principal]);

  const ready = state.kind === "ready" && state.accountId === userId && authReady && !validating;
  function signInAgain() {
    clearToken();
    window.location.assign("/login?next=/feedback-lab");
  }
  return (
    <main id="orovi-main" className="min-h-dvh bg-[#F4F1EA] text-[#0B1F1A]">
      <header className="flex min-h-16 items-center justify-between gap-4 border-b border-[#0B1F1A]/10 px-5 sm:px-8">
        <Link href="/dashboard" className="flex min-h-11 items-center gap-2 text-sm hover:underline">
          <ArrowLeft size={16} aria-hidden="true" /> Back to Orovi
        </Link>
        <button className="min-h-11 text-sm underline-offset-4 hover:underline"
          onClick={async () => { await signOut(); signInAgain(); }}>Sign out</button>
      </header>
      <div className="mx-auto w-full max-w-2xl px-5 py-9 sm:py-14">
        <div className="mb-6 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em]">
          <span className="h-2 w-2 rounded-full bg-[#5DCAA5]" /> Orovi feedback
        </div>
        {ready ? <FeedbackForm key={state.accountId} accountId={state.accountId} signInAgain={signInAgain} /> : (
          <div role="status">
            <h1 className="mb-3 font-serif text-3xl">Send feedback</h1>
            <p className="text-sm text-[#0B1F1A]/70">{state.kind === "error" ? state.message : "Checking your sign-in…"}</p>
            {state.kind === "error" && <Button className="mt-5 bg-[#0B1F1A] text-[#F4F1EA] hover:bg-[#0B1F1A]/90"
              onClick={() => state.signIn ? signInAgain() : setAttempt(value => value + 1)}>
              {state.signIn ? "Sign in again" : "Retry"}
            </Button>}
          </div>
        )}
      </div>
    </main>
  );
}

function FeedbackForm({ accountId, signInAgain }: { accountId: string; signInAgain: () => void }) {
  const [message, setMessage] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const reportId = useRef<string | null>(null);
  const sending = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || !message.trim()) return;
    sending.current = true;
    setSubmitting(true); setError(null); setExpired(false);
    try {
      const session = await currentSession();
      if (!session || session.user.id !== accountId) {
        setExpired(true);
        throw new Error("Your session has expired. Sign in again to send feedback.");
      }
      reportId.current ??= crypto.randomUUID();
      const response = await fetch("/api/feedback-lab", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ id: reportId.current, message: message.trim(), suggestion: suggestion.trim() }),
        cache: "no-store", signal: AbortSignal.timeout(30_000),
      });
      const payload = await response.json();
      if (!response.ok) {
        setExpired(response.status === 401 || response.status === 403);
        throw new Error(payload.error || "Your feedback could not be sent. Please retry.");
      }
      if (payload.sent !== true) throw new Error("Your feedback could not be sent. Please retry.");
      setSent(true);
      setMessage(""); setSuggestion("");
    } catch (err) {
      if (err instanceof SupabaseAuthError && [400, 401, 403].includes(err.status)) {
        setExpired(true);
        setError("Your session has expired. Sign in again to send feedback.");
      } else {
        setError(err instanceof Error && err.name !== "TimeoutError" ? err.message : "Your feedback could not be sent. Please retry.");
      }
    } finally {
      sending.current = false;
      setSubmitting(false);
    }
  }

  if (sent) return (
    <section className="rounded-3xl border border-[#0B1F1A]/10 bg-white/70 p-7 sm:p-9" role="status">
      <span className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#9FE1CB]"><Check size={22} aria-hidden="true" /></span>
      <h1 className="font-serif text-3xl">Feedback sent.</h1>
      <p className="mt-3 text-sm text-[#0B1F1A]/70">Thanks for helping improve Orovi.</p>
      <Button className="mt-7 bg-[#0B1F1A] text-[#F4F1EA] hover:bg-[#0B1F1A]/90"
        onClick={() => { reportId.current = null; setSent(false); }}>Send another</Button>
    </section>
  );
  const fieldClass = "w-full rounded-xl border border-[#0B1F1A]/20 bg-white p-4 text-base text-[#0B1F1A] placeholder:text-[#0B1F1A]/40 focus:border-[#5DCAA5] focus:outline-none focus:ring-2 focus:ring-[#5DCAA5]/25 disabled:opacity-60";
  return (
    <>
      <h1 className="font-serif text-4xl tracking-tight sm:text-[44px]">Something not working?</h1>
      <p className="mb-7 mt-3 text-base text-[#0B1F1A]/70">Tell us what happened. A sentence is enough.</p>
      <form onSubmit={submit} className="space-y-6 rounded-3xl border border-[#0B1F1A]/10 bg-white/70 p-5 sm:p-8" aria-label="Send feedback" aria-busy={submitting}>
        <div>
          <label htmlFor="feedback-message" className="mb-2 block text-sm font-medium">What happened?</label>
          <textarea id="feedback-message" name="message" required maxLength={4000} rows={4}
            className={fieldClass} placeholder="I tried to add a task, but it didn’t save."
            value={message} onChange={event => setMessage(event.target.value)} disabled={submitting} />
        </div>
        <div>
          <label htmlFor="feedback-suggestion" className="mb-2 block text-sm font-medium">What would make it better? <span className="font-normal text-[#0B1F1A]/60">(optional)</span></label>
          <textarea id="feedback-suggestion" name="suggestion" maxLength={2000} rows={2}
            className={fieldClass} placeholder="An idea, a fix, or what you expected."
            value={suggestion} onChange={event => setSuggestion(event.target.value)} disabled={submitting} />
        </div>
        {error && <div role="alert" className="rounded-xl bg-[#F4F1EA] p-4 text-sm">
          <p>{error}</p>
          {expired && <button type="button" className="mt-2 font-medium underline" onClick={signInAgain}>Sign in again</button>}
        </div>}
        <div className="flex flex-col gap-4 border-t border-[#0B1F1A]/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex max-w-[240px] items-start gap-2 text-xs leading-5 text-[#0B1F1A]/60"><MessageSquare size={14} className="mt-0.5 shrink-0" aria-hidden="true" /> Your feedback is linked to your Orovi account.</p>
          <Button type="submit" loading={submitting} disabled={!message.trim() || expired}
            className="w-full bg-[#0B1F1A] text-[#F4F1EA] hover:bg-[#0B1F1A]/90 sm:w-auto">
            {submitting ? "Sending…" : "Send feedback"} {!submitting && <ArrowUpRight size={16} aria-hidden="true" />}
          </Button>
        </div>
      </form>
    </>
  );
}
