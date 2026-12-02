"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { getPrivacyPreferences, updatePrivacyPreferences } from "@/lib/api/privacy";

const key = ["privacy", "preferences"] as const;

/** Uses the same durable account preference as Settings > Trust. */
export function JournalAIAccess() {
  const cache = useQueryClient();
  const preferences = useQuery({ queryKey: key, queryFn: ({ signal }) => getPrivacyPreferences(signal), retry: false });
  const save = useMutation({
    mutationFn: (allowed: boolean) => updatePrivacyPreferences({ remember_journal_entries: allowed }),
    onSuccess: (saved) => { cache.setQueryData(key, saved); },
  });
  if (preferences.isPending) return <p role="status" className="text-sm text-muted-foreground">Loading journal AI access…</p>;
  if (preferences.isError || !preferences.data) return <div role="alert" className="space-y-2 text-sm"><p>Journal AI access could not be loaded.</p><Button variant="outline" onClick={() => void preferences.refetch()}>Try again</Button></div>;
  const prefs = preferences.data;
  const allowed = prefs.remember_journal_entries;
  const active = allowed && prefs.ai_memory_enabled && prefs.privacy_mode === "standard";
  return <section aria-label="Journal AI access" className="mb-6 space-y-2 rounded-xl border border-border bg-card p-4">
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
      <input type="checkbox" className="h-5 w-5 shrink-0 accent-primary" checked={allowed} disabled={save.isPending} onChange={event => save.mutate(event.target.checked)} aria-describedby="journal-ai-explanation" />
      Allow AI to use my journals
    </label>
    <p id="journal-ai-explanation" className="text-sm leading-6 text-muted-foreground">Applies to all your journal entries. Turning this off blocks journal recall, extraction and AI journal tools for future requests. Text already shared in chats or with providers is not removed.</p>
    <p role="status" className="text-sm">{save.isPending ? "Saving journal AI access…" : active ? "AI journal access is on." : "AI journal access is off."}</p>
    {save.isError && <p role="alert" className="text-sm">Your change could not be saved. The previous setting still applies. Try again.</p>}
  </section>;
}
