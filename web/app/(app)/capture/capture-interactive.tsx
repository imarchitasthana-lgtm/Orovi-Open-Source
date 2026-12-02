"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { createTask } from "@/lib/api/tasks";
import { createNote } from "@/lib/api/notes";
import { getJournalToday, saveJournal } from "@/lib/api/journal";
import { ApiError } from "@/lib/api/errors";

type Kind = "task" | "note" | "journal";
type Draft = { kind: Kind; text: string; deadline: string; minutes: string };
const emptyDraft: Draft = { kind: "task", text: "", deadline: "", minutes: "" };

export default function CaptureInteractive() {
  const { principal } = useAuth();
  const client = useQueryClient();
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [readyKey, setReadyKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [storageError, setStorageError] = useState(false);
  const [saved, setSaved] = useState<{ href: string; label: string } | null>(null);
  const busy = useRef(false);
  const key = principal ? `orovi:capture-draft:${principal.profile_id}` : null;
  const ready = key !== null && readyKey === key;

  useEffect(() => {
    setReadyKey(null);
    setDraft(emptyDraft);
    setSaved(null);
    if (!key) return;
    try {
      const raw = sessionStorage.getItem(key);
      const value = raw ? JSON.parse(raw) : null;
      if (
        value &&
        ["task", "note", "journal"].includes(value.kind) &&
        typeof value.text === "string"
      ) {
        setDraft({
          kind: value.kind,
          text: value.text,
          deadline: typeof value.deadline === "string" ? value.deadline : "",
          minutes: typeof value.minutes === "string" ? value.minutes : "",
        });
      }
    } catch {
      setStorageError(true);
    }
    setReadyKey(key);
  }, [key]);

  useEffect(() => {
    if (!ready || !key) return;
    try {
      if (draft.text) sessionStorage.setItem(key, JSON.stringify(draft));
      else sessionStorage.removeItem(key);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [draft, ready, key]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy.current || !ready || !draft.text.trim()) return;
    setSaved(null);
    setError("");
    if (!navigator.onLine) {
      setError(
        "You're offline. Your draft has not been saved to your account. Reconnect, then choose Save.",
      );
      return;
    }
    busy.current = true;
    setSaving(true);
    try {
      const text = draft.text.trim();
      let result: { href: string; label: string };
      if (draft.kind === "task") {
        const task = await createTask({
          title: text.split("\n")[0]!.slice(0, 200),
          description: text.includes("\n") || text.length > 200 ? text : null,
          task_type: "personal",
          deadline: draft.deadline ? new Date(draft.deadline).toISOString() : null,
          estimated_minutes: draft.minutes ? Number(draft.minutes) : null,
        });
        result = { href: `/tasks/${task.id}`, label: "Open task" };
      } else if (draft.kind === "note") {
        const note = await createNote(text.split("\n")[0]!.slice(0, 200), text);
        result = { href: `/notes/${note.id}`, label: "Open note" };
      } else {
        const today = await getJournalToday();
        await saveJournal(today.id, {
          content: today.content ? `${today.content}\n\n${text}` : text,
          content_format: today.content_format,
          revision_id: today.revision_id,
        });
        result = { href: `/journal/${today.id}`, label: "Open journal" };
      }
      // Clear recovery data even if navigation unmounted this form mid-save.
      if (key) {
        try {
          sessionStorage.removeItem(key);
        } catch {
          /* keep success feedback */
        }
      }
      setDraft(emptyDraft);
      setSaved(result);
      for (const domain of ["tasks", "notes", "journal", "search"])
        void client.invalidateQueries({ queryKey: [domain] });
    } catch (cause) {
      const uncertain = !(cause instanceof ApiError) || cause.status === 0 || cause.status >= 500;
      setError(
        uncertain
          ? "We couldn't confirm the save. Your draft is still here. Check the destination before saving again to avoid a duplicate."
          : `Not saved. ${cause.message} Your draft is still here.`,
      );
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="grid gap-4 rounded-2xl border border-border bg-card p-5"
      aria-label="Quick capture"
    >
      <fieldset disabled={saving || !ready} className="grid gap-4">
        <legend className="mb-2 text-sm font-medium">Save as</legend>
        <div className="flex flex-wrap gap-3">
          {(["task", "note", "journal"] as const).map((kind) => (
            <label
              key={kind}
              className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 capitalize"
            >
              <input
                type="radio"
                name="kind"
                checked={draft.kind === kind}
                onChange={() => setDraft({ ...draft, kind })}
              />
              {kind}
            </label>
          ))}
        </div>
        <label className="grid gap-2 text-sm font-medium">
          What do you want to remember?
          <textarea
            autoFocus
            required
            maxLength={10000}
            rows={5}
            value={draft.text}
            onChange={(e) => setDraft({ ...draft, text: e.target.value })}
            placeholder="Write a task, a thought, or a reflection…"
            className="w-full rounded-lg border border-border bg-background p-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        {draft.kind === "task" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-2 text-sm">
              Due date (optional)
              <input
                type="datetime-local"
                value={draft.deadline}
                onChange={(e) => setDraft({ ...draft, deadline: e.target.value })}
                className="min-h-11 min-w-0 rounded-lg border border-border bg-background p-2"
              />
            </label>
            <label className="grid gap-2 text-sm">
              Estimated minutes (optional)
              <input
                type="number"
                min="1"
                max="1440"
                value={draft.minutes}
                onChange={(e) => setDraft({ ...draft, minutes: e.target.value })}
                className="min-h-11 rounded-lg border border-border bg-background p-2"
              />
            </label>
          </div>
        )}
        <p className="text-sm text-muted-foreground">
          {draft.kind === "journal"
            ? "Adds to today's journal without replacing what you already wrote."
            : "You choose the destination. No AI is needed."}
        </p>
        <Button type="submit" disabled={!draft.text.trim()}>
          {saving ? "Saving…" : "Save"}
        </Button>
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {saved && (
        <div role="status" className="flex flex-wrap items-center gap-3 text-sm">
          <span>Saved to your account.</span>
          <Link className="underline" href={saved.href}>
            {saved.label}
          </Link>
        </div>
      )}
      {draft.text && (
        <p role="status" className="text-xs text-muted-foreground">
          {storageError
            ? "This browser cannot keep a recovery draft. Keep this page open until you save."
            : "Draft kept in this browser tab; it has not been saved to your account yet. Closing the tab may remove it."}
        </p>
      )}
    </form>
  );
}
