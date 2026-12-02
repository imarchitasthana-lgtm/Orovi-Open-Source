"use client";

import { useEffect, useMemo, useState } from "react";
import { Edit, MoreHorizontal, Search, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "@/components/ui/search-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toast-helpers";
import type { AIMemory, MemorySource } from "@/lib/api/privacy";
import {
  deleteMemory,
  disableSimilarMemories,
  listMemories,
  searchMemories,
  updateMemory,
} from "@/lib/api/privacy";

import { SettingsCard } from "../../components/settings-card";

const sourceLabel: Record<MemorySource, string> = {
  conversation: "Conversation",
  journal: "Journal",
  reading: "Reading",
  task: "Task",
  goal: "Goal",
  manual: "Manual",
  imported: "Imported",
};

const sourceOptions: { value: MemorySource | "all"; label: string }[] = [
  { value: "all", label: "All sources" },
  { value: "conversation", label: "Conversation" },
  { value: "journal", label: "Journal" },
  { value: "reading", label: "Reading" },
  { value: "task", label: "Task" },
  { value: "goal", label: "Goal" },
  { value: "manual", label: "Manual" },
  { value: "imported", label: "Imported" },
];

function ImportanceBadge({ level }: { level: number }) {
  if (level >= 0.8) return <Badge variant="success">High</Badge>;
  if (level >= 0.5) return <Badge variant="warning">Medium</Badge>;
  return <Badge variant="secondary">Low</Badge>;
}

/**
 * AI Memory Center.
 *
 * Browse, search, filter, edit, and delete every memory the AI has
 * formed. Each action is confirmed before it is applied.
 */
export function MemoryCenterSection() {
  const [memories, setMemories] = useState<AIMemory[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<MemorySource | "all">("all");
  const [editing, setEditing] = useState<AIMemory | null>(null);
  const [deleting, setDeleting] = useState<AIMemory | null>(null);
  const [disabling, setDisabling] = useState<AIMemory | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const all = await listMemories();
      if (!cancelled) {
        setMemories(all);
        setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function refresh() {
      const results = await searchMemories(query, {
        source: source === "all" ? undefined : source,
      });
      if (!cancelled) setMemories(results);
    }
    void refresh();
    return () => {
      cancelled = true;
    };
  }, [query, source]);

  const filteredMemories = useMemo(() => memories, [memories]);

  const handleUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const title = formData.get("title") as string;
    const description = formData.get("description") as string;
    const tags = (formData.get("tags") as string)
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    await updateMemory(editing.id, { title, description, tags });
    setMemories((prev) =>
      prev.map((m) => (m.id === editing.id ? { ...m, title, description, tags } : m)),
    );
    setEditing(null);
    toast.success("Memory updated");
  };

  const handleDelete = async () => {
    if (!deleting) return;
    await deleteMemory(deleting.id);
    setMemories((prev) => prev.filter((m) => m.id !== deleting.id));
    setDeleting(null);
    toast.success("Memory deleted");
  };

  const handleDisableSimilar = async () => {
    if (!disabling) return;
    const count = await disableSimilarMemories(disabling.id);
    setMemories((prev) =>
      prev.map((m) => {
        if (m.id === disabling.id) return { ...m, archived: true };
        const tags = new Set(disabling.tags);
        if (m.tags.some((t) => tags.has(t))) return { ...m, archived: true };
        return m;
      }),
    );
    setDisabling(null);
    toast.success(`${count} similar memories disabled`);
  };

  return (
    <div className="space-y-6">
      <SettingsCard
        title="AI Memory Center"
        description="Review every memory the AI uses. You can edit, delete, or disable similar memories at any time."
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchInput
            placeholder="Search memories..."
            value={query}
            onChange={setQuery}
            className="flex-1"
          />
          <Select
            value={source}
            onValueChange={(value) => setSource(value as MemorySource | "all")}
          >
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sourceOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-3 pt-2">
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading memories...</p>
          ) : filteredMemories.length === 0 ? (
            <EmptyState
              title="No memories found"
              description="Try adjusting your search or source filter."
              icon={Search}
            />
          ) : (
            filteredMemories.map((memory) => (
              <div
                key={memory.id}
                className="rounded-md border border-border/50 p-4 transition-colors hover:bg-accent/20"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-foreground">{memory.title}</p>
                      <Badge variant="secondary">{sourceLabel[memory.source]}</Badge>
                      <ImportanceBadge level={memory.importance} />
                    </div>
                    <p className="text-sm text-muted-foreground">{memory.description}</p>
                    {memory.reason ? (
                      <p className="text-xs text-muted-foreground">
                        <span className="font-medium">Why:</span> {memory.reason}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-1 pt-1">
                      {memory.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Created {new Date(memory.created_at).toLocaleDateString()}
                      {memory.last_used_at
                        ? ` · Last used ${new Date(memory.last_used_at).toLocaleDateString()}`
                        : " · Never used"}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2 pt-2 sm:pt-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${memory.title}`}
                      onClick={() => setEditing(memory)}
                    >
                      <Edit className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${memory.title}`}
                      onClick={() => setDeleting(memory)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Disable similar to ${memory.title}`}
                      onClick={() => setDisabling(memory)}
                    >
                      <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </SettingsCard>

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={() => setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit memory</DialogTitle>
            <DialogDescription>
              Update how this memory is described. The AI will use the new text.
            </DialogDescription>
          </DialogHeader>
          {editing ? (
            <form id="edit-memory-form" onSubmit={handleUpdate} className="space-y-4">
              <div className="space-y-1">
                <label htmlFor="memory-title" className="text-sm font-medium text-foreground">
                  Title
                </label>
                <Input
                  id="memory-title"
                  name="title"
                  defaultValue={editing.title}
                  required
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="memory-description"
                  className="text-sm font-medium text-foreground"
                >
                  Description
                </label>
                <Input
                  id="memory-description"
                  name="description"
                  defaultValue={editing.description}
                  required
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="memory-tags" className="text-sm font-medium text-foreground">
                  Tags (comma-separated)
                </label>
                <Input id="memory-tags" name="tags" defaultValue={editing.tags.join(", ")} />
              </div>
            </form>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" form="edit-memory-form">
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={!!deleting} onOpenChange={() => setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this memory?</DialogTitle>
            <DialogDescription>
              {deleting ? (
                <>
                  <span className="font-medium text-foreground">{deleting.title}</span> will be
                  permanently removed. This cannot be undone.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Disable similar confirmation */}
      <Dialog open={!!disabling} onOpenChange={() => setDisabling(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disable similar memories?</DialogTitle>
            <DialogDescription>
              {disabling ? (
                <>
                  This will disable <span className="font-medium text-foreground">{disabling.title}</span>{" "}
                  and any memories that share its tags. They will no longer influence the AI.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDisabling(null)}>
              Cancel
            </Button>
            <Button variant="secondary" onClick={handleDisableSimilar}>
              Disable similar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
