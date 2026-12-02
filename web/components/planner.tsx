"use client";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { acceptDay, listPlans, proposeDay, undoDay, type DayPlan } from "@/lib/api/planner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function AdaptivePlanner() {
  const queryClient = useQueryClient();
  const [day, setDay] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
  });
  const [timezone, setTimezone] = useState("UTC");
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("17:00");
  const [plan, setPlan] = useState<DayPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  }, []);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setPlan(null);
    setError(null);
    listPlans().then(plans => {
      if (!cancelled) setPlan(plans.filter(p => p.state === "accepted" && p.settings.date === day).at(-1) ?? null);
    }).catch(() => { if (!cancelled) setError("Could not load saved plans. You can retry by generating a proposal."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [day]);
  async function perform(action: () => Promise<DayPlan>) {
    setBusy(true); setError(null);
    try { setPlan(await action()); await queryClient.invalidateQueries(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Could not update your plan."); }
    finally { setBusy(false); }
  }
  let validationError: string | null = null;
  if (!day || !start || !end) validationError = "Choose a date and planning hours.";
  else if (end <= start) validationError = "End time must be after start time.";
  try {
    new Intl.DateTimeFormat(undefined, { timeZone: timezone });
  } catch {
    validationError = "Enter a valid timezone, such as America/New_York.";
  }
  const showTime = (value: string) => new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", timeZone: plan?.settings.timezone ?? "UTC" }).format(new Date(value));
  function discardProposal() {
    setPlan(current => current?.state === "proposed" ? null : current);
  }
  return <Card>
    <CardHeader><CardTitle>Plan a realistic day</CardTitle></CardHeader>
    <CardContent className="space-y-4">
      <p className="text-sm text-muted-foreground">Orovi fits estimated tasks around your commitments. Review the proposal before anything is scheduled.</p>
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="space-y-1 text-sm">Date<Input type="date" value={day} onChange={e => { setPlan(null); setDay(e.target.value); }} disabled={busy} /></label>
        <label className="space-y-1 text-sm">Start<Input type="time" value={start} onChange={e => { discardProposal(); setStart(e.target.value); }} disabled={busy} /></label>
        <label className="space-y-1 text-sm">End<Input type="time" value={end} onChange={e => { discardProposal(); setEnd(e.target.value); }} disabled={busy} /></label>
        <label className="space-y-1 text-sm">Timezone<Input value={timezone} onChange={e => { discardProposal(); setTimezone(e.target.value); }} disabled={busy} /></label>
      </div>
      <Button disabled={busy || loading || !!validationError} onClick={() => perform(() => proposeDay({ date: day, timezone, start, end }))}>{busy ? "Working…" : "Suggest a plan"}</Button>
      {loading && <p role="status" className="text-sm text-muted-foreground">Loading saved plans…</p>}
      {validationError && <p role="status" className="text-sm text-muted-foreground">{validationError}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {plan && <div className="space-y-3" aria-live="polite">
        <p className="text-sm font-medium">{plan.state === "proposed" ? "Proposed schedule" : `Plan ${plan.state}`}</p>
        <p className="text-sm text-muted-foreground">{plan.settings.date} · {plan.settings.start}–{plan.settings.end} · {plan.settings.timezone}</p>
        {plan.blocks.length === 0 && <p className="text-sm text-muted-foreground">No tasks fit this window. Add duration estimates or adjust your planning hours.</p>}
        <ol className="space-y-2">{plan.blocks.map(block => <li key={block.task_id} className="rounded-lg border border-border p-3 text-sm">
          <strong>{block.title}</strong><span className="ml-2">{showTime(block.start_at)}–{showTime(block.end_at)}</span>
          <p className="mt-1 text-muted-foreground">{block.reason}</p>
        </li>)}</ol>
        {plan.unscheduled.length > 0 && <div className="text-sm"><p>Still unscheduled</p><ul>{plan.unscheduled.map(task => <li key={task.task_id}>{task.title}: {task.reason === "missing_estimate" ? "add an estimate" : "needs more available time"}</li>)}</ul></div>}
        {plan.state === "proposed" && <Button disabled={busy || plan.blocks.length === 0} onClick={() => perform(() => acceptDay(plan.id))}>Approve these time blocks</Button>}
        {plan.state === "accepted" && <Button variant="secondary" disabled={busy} onClick={() => perform(() => undoDay(plan.id))}>Undo unchanged blocks</Button>}
      </div>}
    </CardContent>
  </Card>;
}
