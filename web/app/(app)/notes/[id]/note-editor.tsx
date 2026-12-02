"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { getNote, updateNote, type Note } from "@/lib/api/notes";
import { ApiError } from "@/lib/api/errors";

export default function NoteEditor({ id }: { id: string }) {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["notes", id], queryFn: ({ signal }) => getNote(id, signal) });
  const [base, setBase] = useState<Note | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [conflict, setConflict] = useState(false);
  const busy = useRef(false);
  useEffect(() => {
    if (!base && query.data) { setBase(query.data); setTitle(query.data.title); setContent(query.data.content); }
  }, [base, query.data]);
  const dirty = base !== null && (title !== base.title || content !== base.content);
  useEffect(() => {
    if (!dirty) return;
    const guard = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);

  async function save() {
    if (!base || busy.current || conflict) return;
    busy.current = true; setSaving(true); setMessage("");
    try {
      const note = await updateNote(id, title.trim(), content, base.revision);
      setBase(note); setTitle(note.title); setContent(note.content);
      client.setQueryData(["notes", id], note);
      void client.invalidateQueries({ queryKey: ["notes"] });
      void client.invalidateQueries({ queryKey: ["search"] });
      setMessage("Saved to your account.");
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 409) {
        setConflict(true);
        setMessage("This note changed on another device. Your edits are still here. Copy them before loading the latest version.");
      } else setMessage("We couldn't confirm the save. Your edits are still here. Keep this page open and check the saved version before trying again.");
    } finally { busy.current = false; setSaving(false); }
  }

  async function loadLatest() {
    try {
      const latest = await getNote(id);
      setBase(latest); setTitle(latest.title); setContent(latest.content); setConflict(false); setMessage("Latest version loaded.");
    } catch { setMessage("Couldn't load the latest version. Your edits are still here."); }
  }

  if (query.isLoading || (!base && !query.isError)) return <p role="status">Loading note…</p>;
  if (query.isError && !base) return <div role="alert"><p>We couldn't open this note.</p><Button onClick={() => void query.refetch()}>Try again</Button></div>;
  return <div className="mx-auto grid w-full max-w-2xl gap-4">
    <Link href="/notes" onClick={(event) => { if (dirty && !window.confirm("Leave without saving these edits?")) event.preventDefault(); }} className="text-sm underline">Back to notes</Link>
    <h1 className="text-2xl font-semibold">Edit note</h1>
    <label className="grid gap-2 text-sm">Title<input disabled={saving} maxLength={200} value={title} onChange={(e) => { setTitle(e.target.value); setMessage(""); }} className="min-h-11 rounded-lg border border-border bg-background p-3" /></label>
    <label className="grid gap-2 text-sm">Note<textarea disabled={saving} rows={14} maxLength={100000} value={content} onChange={(e) => { setContent(e.target.value); setMessage(""); }} className="rounded-lg border border-border bg-background p-3 text-base" /></label>
    <p role="status" className="text-sm text-muted-foreground">{message || (saving ? "Saving…" : dirty ? "Unsaved changes. Choose Save to keep your edits." : "Saved version loaded.")}</p>
    {conflict && <Button variant="outline" onClick={() => { if (window.confirm("Replace your unsaved edits with the latest saved version? Copy your edits first.")) void loadLatest(); }}>Load latest version</Button>}
    <Button disabled={saving || !dirty || !title.trim() || conflict} onClick={() => void save()}>{saving ? "Saving…" : "Save"}</Button>
  </div>;
}
