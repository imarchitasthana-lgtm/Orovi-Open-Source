"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Route } from "next";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Send, Square } from "lucide-react";

import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useChatStream } from "@/hooks/use-ai-chat";
import { getPersonalAI } from "@/lib/api/personal-ai";
import { OviRobot } from "./ovi-robot";

const RESTORE_EVENT = "orovi:show-companion";
const guideSteps = [
  {
    href: "/growth-graph",
    title: "Find your direction",
    detail: "Choose one goal that matters to you.",
  },
  {
    href: "/weekly",
    title: "Make room this week",
    detail: "Choose a small outcome and a realistic pace.",
  },
  {
    href: "/dashboard",
    title: "Take one step today",
    detail: "Start with one priority. The rest can wait.",
  },
  {
    href: "/progress",
    title: "Notice what changed",
    detail: "Save evidence, reflect, and adjust.",
  },
] as const;

export function ShowCompanionButton() {
  return (
    <Button variant="outline" onClick={() => window.dispatchEvent(new Event(RESTORE_EVENT))}>
      Show Ovi companion
    </Button>
  );
}

export function OviCompanion() {
  const { principal } = useAuth();
  // Changing accounts remounts all local conversation and visibility state.
  return principal ? <Companion key={principal.profile_id} /> : null;
}

function Companion() {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const restore = () => {
      setHidden(false);
      setOpen(true);
    };
    window.addEventListener(RESTORE_EVENT, restore);
    return () => window.removeEventListener(RESTORE_EVENT, restore);
  }, []);
  if (hidden) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label="Open Ovi, your Orovi guide"
          className="ovi-launcher group fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] right-3 z-40 flex h-16 w-16 items-center justify-center rounded-full border border-primary/20 bg-card/95 shadow-xl backdrop-blur-md transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:bottom-5 md:right-5 md:h-20 md:w-20"
        >
          <OviRobot className="h-[76px] w-[65px] md:h-[94px] md:w-20" />
          <span className="pointer-events-none absolute -left-12 rounded-full border border-border bg-card px-2 py-1 text-xs text-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            Ovi
          </span>
        </button>
      </DialogTrigger>
      <DialogContent className="bottom-[calc(5rem+env(safe-area-inset-bottom))] left-2 right-2 top-auto max-h-[min(720px,calc(100dvh-7rem))] w-auto max-w-none translate-x-0 translate-y-0 gap-0 overflow-y-auto rounded-3xl p-0 sm:bottom-6 sm:left-auto sm:right-6 sm:w-[390px] sm:max-w-[calc(100vw-3rem)]">
        <div className="border-b border-border/60 bg-primary/[.04] px-5 pb-4 pt-5">
          <div className="flex items-center gap-3 pr-6">
            <OviRobot className="h-20 w-[68px] shrink-0" />
            <div>
              <p className="text-[10px] uppercase tracking-[.2em] text-primary">A little support</p>
              <DialogTitle className="mt-1 text-xl font-medium">Hi, I’m Ovi.</DialogTitle>
              <DialogDescription className="mt-1 text-sm">
                One small step, together.
              </DialogDescription>
            </div>
          </div>
        </div>
        <CompanionPanel onNavigate={() => setOpen(false)} />
        <div className="flex items-center justify-between gap-2 border-t border-border/60 px-5 py-3 text-xs text-muted-foreground">
          <span>You choose what happens next.</span>
          <button
            type="button"
            className="min-h-10 rounded-lg px-2 underline underline-offset-4"
            onClick={() => {
              setOpen(false);
              setHidden(true);
            }}
          >
            Hide for this visit
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CompanionPanel({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  const [mode, setMode] = useState<"guide" | "chat">("guide");
  const [draft, setDraft] = useState("");
  const [conversationId, setConversationId] = useState<string>();
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; text: string }[]>([]);
  const stream = useChatStream(conversationId);
  const provider = useQuery({
    queryKey: ["personal-ai"],
    queryFn: ({ signal }) => getPersonalAI(signal),
    retry: false,
  });
  const current = guideSteps.find((step) => pathname === step.href);
  async function send() {
    const text = draft.trim();
    if (!text || stream.isStreaming) return;
    setDraft("");
    setMessages((previous) => [...previous, { role: "user" as const, text }].slice(-12));
    try {
      const response = await stream.send({
        user_message: `I'm asking Ovi, Orovi's small app guide. I'm on the ${current?.title ?? "app"} screen. Please reply briefly and kindly, using only my permitted context. Orovi's guide links are Growth Graph (/growth-graph), Weekly plan (/weekly), Today (/dashboard), Progress (/progress), and AI settings (/settings/ai). Don't claim to change anything for me. My question: ${text}`,
      });
      setConversationId(response.conversation_id);
      setMessages((previous) =>
        [...previous, { role: "assistant" as const, text: response.message.content }].slice(-12),
      );
    } catch {
      /* The shared chat hook exposes the error and cancellation state. */
    }
  }
  const personal = provider.data?.available && provider.data.enabled && provider.data.configured;
  return (
    <div className="space-y-4 px-5 py-4">
      <div className="flex gap-2" aria-label="Companion mode">
        <Button
          size="sm"
          variant={mode === "guide" ? "default" : "outline"}
          aria-pressed={mode === "guide"}
          onClick={() => setMode("guide")}
        >
          Guide me
        </Button>
        <Button
          size="sm"
          variant={mode === "chat" ? "default" : "outline"}
          aria-pressed={mode === "chat"}
          onClick={() => setMode("chat")}
        >
          Talk it through
        </Button>
      </div>
      {mode === "guide" ? (
        <>
          <p className="text-sm leading-6 text-muted-foreground">
            {current
              ? `${current.detail} You don’t have to plan everything at once.`
              : "A little direction can make the day feel lighter. Start wherever you are."}
          </p>
          <nav aria-label="Ovi app guide" className="space-y-2">
            {guideSteps.map((step, index) => (
              <Link
                key={step.href}
                href={step.href}
                onClick={onNavigate}
                aria-current={pathname === step.href ? "page" : undefined}
                className="flex min-h-16 items-center gap-3 rounded-2xl border border-border/60 px-3 py-3 transition-colors hover:border-primary/40 hover:bg-primary/[.05]"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs text-primary">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{step.title}</span>
                  <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                    {step.detail}
                  </span>
                </span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            ))}
          </nav>
          <p className="text-xs leading-5 text-muted-foreground">
            Guides work without AI. For personal suggestions, talk with your selected AI using the
            context you’ve allowed.
          </p>
        </>
      ) : (
        <>
          <p className="text-xs leading-5 text-muted-foreground">
            {provider.isPending
              ? "Checking your AI settings…"
              : provider.error
                ? "Provider settings couldn’t load. Check AI settings before sharing context."
                : personal
                  ? `Using your ${provider.data?.provider} provider · ${provider.data?.model}.`
                  : "Uses Orovi’s configured AI when available."}{" "}
            Prompts and permitted context go to the selected provider. Responses can be mistaken.
          </p>
          <div
            role="log"
            aria-label="Conversation with Ovi"
            className="max-h-52 space-y-3 overflow-y-auto overscroll-contain rounded-2xl bg-primary/[.03] p-3 text-sm leading-6"
          >
            {!messages.length && (
              <p className="text-muted-foreground">
                What would make today a little easier? I can help you think through a goal or find a
                manageable next step.
              </p>
            )}
            {messages.map((message, index) => (
              <div
                key={index}
                className={
                  message.role === "user"
                    ? "ml-5 rounded-xl bg-primary/10 p-3"
                    : "mr-2 whitespace-pre-wrap break-words"
                }
              >
                <span className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  {message.role === "user" ? "You" : "Ovi"}
                </span>
                {message.text}
              </div>
            ))}
            {stream.isStreaming && (
              <p role="status" className="whitespace-pre-wrap break-words">
                {stream.streamedText || "Thinking with you…"}
              </p>
            )}
          </div>
          {stream.error && (
            <p role="alert" className="text-sm text-destructive">
              {stream.error.message} Your message wasn’t resent. You can try again when you’re
              ready.
            </p>
          )}
          {stream.isCancelled && (
            <p role="status" className="text-xs text-muted-foreground">
              Response stopped.
            </p>
          )}
          {!messages.length && (
            <button
              type="button"
              className="min-h-10 rounded-full border border-primary/20 px-3 text-xs text-primary"
              onClick={() => setDraft("Help me choose one manageable next step.")}
            >
              Help me choose one small step
            </button>
          )}
          <form
            className="flex items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void send();
            }}
          >
            <label className="min-w-0 flex-1">
              <span className="sr-only">Message Ovi</span>
              <textarea
                rows={2}
                maxLength={4000}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="What’s on your mind?"
                className="w-full resize-none rounded-2xl border border-border bg-background p-3 text-base focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
            {stream.isStreaming ? (
              <Button type="button" size="icon" iconLabel="Stop response" onClick={stream.cancel}>
                <Square size={16} />
              </Button>
            ) : (
              <Button
                type="submit"
                size="icon"
                iconLabel="Send message to Ovi"
                disabled={!draft.trim() || provider.isPending || Boolean(provider.error)}
              >
                <Send size={17} />
              </Button>
            )}
          </form>
        </>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <Link
          href={"/settings/ai" as Route}
          onClick={onNavigate}
          className="min-h-9 underline underline-offset-4"
        >
          Choose your AI provider
        </Link>
        <Link href="/chat" onClick={onNavigate} className="min-h-9 underline underline-offset-4">
          Chat history
        </Link>
      </div>
    </div>
  );
}
