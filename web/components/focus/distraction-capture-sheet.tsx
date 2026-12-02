"use client";

import { useState } from "react";
import { Lightbulb, ListTodo, HelpCircle, X, ArrowRight } from "lucide-react";

import Card from "./_card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { DISTRACTION_KIND_LABEL, DISTRACTION_KINDS } from "@/lib/focus/constants";
import type { DistractionKind } from "@/lib/focus/types";

import { cn } from "@/lib/utils/cn";

/**
 * Distraction capture sheet — captures thoughts during a session
 * WITHOUT breaking flow. Three kinds (idea/task/question), inline
 * text, dismiss or promote action.
 */
export function DistractionCaptureSheet({
  open,
  onClose,
  onCapture,
  onPromote,
}: {
  open: boolean;
  onClose: () => void;
  onCapture: (kind: DistractionKind, text: string) => void;
  onPromote: (text: string) => void;
}) {
  const [kind, setKind] = useState<DistractionKind>("idea");
  const [text, setText] = useState("");

  if (!open) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 px-4 pb-4 md:px-8 md:pb-8"
      role="dialog"
      aria-label="Capture distraction"
    >
      <Card className="mx-auto max-w-2xl p-5 shadow-elevation3">
        <Card.Header className="p-0 mb-3 flex-row items-center justify-between">
          <Card.Title className="text-sm font-medium uppercase tracking-wide">
            Park this thought — keep your focus intact
          </Card.Title>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </Card.Header>

        <div className="grid gap-3">
          <div className="flex flex-wrap gap-2">
            {DISTRACTION_KINDS.map((k) => {
              const Icon =
                k === "idea" ? Lightbulb : k === "task" ? ListTodo : HelpCircle;
              const selected = k === kind;
              return (
                <button
                  type="button"
                  key={k}
                  onClick={() => setKind(k)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition",
                    selected
                      ? "border-focus/70 bg-focus/10 text-focus"
                      : "border-border/40 hover:border-focus/40",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {DISTRACTION_KIND_LABEL[k]}
                </button>
              );
            })}
          </div>

          <textarea
            value={text}
            onChange={(ev) => setText(ev.target.value)}
            placeholder={placeholderFor(kind)}
            rows={2}
            className="w-full rounded-md border border-border/40 bg-card/40 px-3 py-2 text-sm focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus/40"
          />

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground">
              Saved to this session. Promote later from history.
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={!text.trim()}
                onClick={() => {
                  onCapture(kind, text.trim());
                  setText("");
                }}
              >
                Park
              </Button>
              <Button
                variant="default"
                size="sm"
                disabled={!text.trim()}
                onClick={() => {
                  if (kind !== "task") {
                    onCapture(kind, text.trim());
                  } else {
                    onPromote(text.trim());
                  }
                  setText("");
                }}
              >
                <span className="inline-flex items-center gap-1.5">
                  {kind === "task" ? "Promote to task" : "Save & close"}
                  <ArrowRight className="h-3 w-3" />
                </span>
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

function placeholderFor(kind: DistractionKind): string {
  switch (kind) {
    case "idea":
      return "What if we…";
    case "task":
      return "Pick up supplies on the way home";
    case "question":
      return "Ask Anya about the new funding lead";
  }
}
