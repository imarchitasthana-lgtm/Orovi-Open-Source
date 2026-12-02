"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { listNotes, notesQueryKey } from "@/lib/api/notes";

export default function NotesPage() {
  const [query, setQuery] = useState("");
  const notes = useQuery({ queryKey: notesQueryKey, queryFn: ({ signal }) => listNotes(signal) });
  const filtered = (notes.data ?? [])
    .filter((note) =>
      `${note.title} ${note.content}`
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase()),
    )
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Notes"
        description="Thoughts, ideas, and things worth keeping. No templates required."
        action={
          <Button asChild>
            <Link href="/capture">Capture a note</Link>
          </Button>
        }
      />
      <label className="grid max-w-lg gap-2 text-sm">
        Find a note
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-h-11 rounded-lg border border-border bg-background p-3"
        />
      </label>
      {notes.isLoading && <p role="status">Loading your notes…</p>}
      {notes.isError && (
        <div role="alert">
          <p>We couldn't load your notes.</p>
          <Button variant="outline" onClick={() => void notes.refetch()}>
            Try again
          </Button>
        </div>
      )}
      {notes.isSuccess && filtered.length === 0 && (
        <p className="text-muted-foreground">
          {query
            ? "No notes match this search."
            : "Start with one thought. Choose Note in Capture to keep it here."}
        </p>
      )}
      <ul className="grid gap-3 md:grid-cols-2">
        {filtered.map((note) => (
          <li key={note.id}>
            <Link
              href={`/notes/${note.id}`}
              className="block rounded-xl border border-border bg-card p-5 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <h2 className="font-medium">{note.title}</h2>
              <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm text-muted-foreground">
                {note.content}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
