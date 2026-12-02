"use client";

import { useState } from "react";
import { Check } from "lucide-react";

import Card from "./_card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
  ENERGY_AFTER_LABEL,
  ENERGY_AFTER_VALUES,
  SESSION_QUALITIES,
  SESSION_QUALITY_LABEL,
} from "@/lib/focus/constants";
import type {
  CompletedSession,
  EnergyAfter,
  SessionQuality,
  SessionReflection,
  TaskLite,
} from "@/lib/focus/types";

import { cn } from "@/lib/utils/cn";

/**
 * Completion reflection card — captured at session-end.
 * Five fields (Locked contract):
 *  - outcome                (free text)
 *  - energy_after           (drained | steady | energized)
 *  - quality                (flow | productive | scattered | stuck)
 *  - next_step_task_id      (optional)
 *  - linked_journal_entry_id (optional)
 */
export function CompletionReflectionCard({
  session,
  openTasks,
  onSubmit,
}: {
  session: CompletedSession;
  openTasks: TaskLite[];
  onSubmit: (reflection: SessionReflection) => void;
}) {
  const [outcome, setOutcome] = useState<string>(session.reflection.outcome);
  const [energy, setEnergy] = useState<EnergyAfter>(session.reflection.energy_after);
  const [quality, setQuality] = useState<SessionQuality>(session.reflection.quality);
  const [nextStep, setNextStep] = useState<string | null>(session.reflection.next_step_task_id);
  const [linkJournal, setLinkJournal] = useState<boolean>(
    !!session.reflection.linked_journal_entry_id,
  );

  return (
    <Card className="p-6 md:p-8">
      <Card.Header className="p-0">
        <Badge variant="focus" className="mx-auto">Reflect</Badge>
        <Card.Title className="mt-4 text-center text-xl font-semibold">
          What moved?
        </Card.Title>
        <Card.Description className="mt-2 text-center text-sm text-muted-foreground">
          Five quick fields. Orovi updates your focus score from here.
        </Card.Description>
      </Card.Header>

      <div className="mt-8 grid gap-6">
        <Field label="What did you accomplish?">
          <textarea
            value={outcome}
            onChange={(ev) => setOutcome(ev.target.value)}
            rows={3}
            placeholder="One paragraph, plain language."
            className="w-full rounded-md border border-border/40 bg-card/40 px-3 py-2 text-sm focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus/40"
          />
        </Field>

        <Field label="Energy after">
          <SegRow>
            {ENERGY_AFTER_VALUES.map((e) => (
              <Seg
                key={e}
                selected={energy === e}
                onClick={() => setEnergy(e)}
                label={ENERGY_AFTER_LABEL[e]}
              />
            ))}
          </SegRow>
        </Field>

        <Field label="Quality">
          <SegRow>
            {SESSION_QUALITIES.map((q) => (
              <Seg
                key={q}
                selected={quality === q}
                onClick={() => setQuality(q)}
                label={SESSION_QUALITY_LABEL[q]}
              />
            ))}
          </SegRow>
        </Field>

        <Field label="Next step">
          <select
            value={nextStep ?? ""}
            onChange={(ev) => setNextStep(ev.target.value || null)}
            className="w-full rounded-md border border-border/40 bg-card/40 px-3 py-2 text-sm focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus/40"
          >
            <option value="">— No next step —</option>
            {openTasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Journal link">
          <label className="inline-flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={linkJournal}
              onChange={(ev) => setLinkJournal(ev.target.checked)}
              className="rounded border-border/40 text-focus focus:ring-focus/40"
            />
            Add this reflection as a journal highlight.
          </label>
        </Field>
      </div>

      <Card.Footer className="mt-8 justify-end p-0">
        <Button
          variant="default"
          size="lg"
          className="px-6"
          onClick={() =>
            onSubmit({
              outcome: outcome.trim(),
              energy_after: energy,
              quality,
              next_step_task_id: nextStep,
              linked_journal_entry_id: linkJournal ? "auto-suggested" : null,
            })
          }
        >
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4" /> Save reflection
          </span>
        </Button>
      </Card.Footer>
    </Card>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {children}
    </div>
  );
}

function SegRow({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{children}</div>;
}

function Seg({
  selected,
  onClick,
  label,
}: {
  selected: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-md border px-3 py-2 text-sm transition",
        selected
          ? "border-focus/70 bg-focus/10 text-focus"
          : "border-border/40 bg-card/40 hover:border-focus/40",
      )}
    >
      {label}
    </button>
  );
}
