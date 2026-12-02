"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { AiQuestionChip } from "@/lib/ai/home-suggestions";
import { cn } from "@/lib/utils/cn";

export interface AiQuestionsProps {
  questions: AiQuestionChip[];
  className?: string;
}

export function AiQuestions({ questions, className }: AiQuestionsProps) {
  if (questions.length === 0) return null;
  return (
    <Card
      data-testid="ai-questions"
      aria-label="Questions you may want to ask"
      className={cn("border-border/40 bg-card/60 p-6 surface-premium", className)}
    >
      <header className="mb-4 flex items-end justify-between gap-2">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
            Questions you may want to ask
          </p>
        </div>
      </header>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {questions.map((q) => (
          <li key={q.id}>
            <Link
              href={`/chat?prefill=${encodeURIComponent(q.prompt)}`}
              data-testid={`ai-question-chip-${q.id}`}
              className={cn(
                "group flex h-full items-start gap-3 rounded-2xl border border-border/40 bg-card/60 p-4 text-sm",
                "transition-all motion-safe:hover:-translate-y-0.5 motion-safe:hover:border-primary/40 motion-safe:hover:bg-card/80 motion-reduce:transform-none",
              )}
            >
              <span className="flex-1">
                <p className="font-medium text-foreground">{q.label}</p>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                  {q.prompt}
                </p>
              </span>
              <ArrowUpRight
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5"
              />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
