"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { createTask } from "@/lib/api/tasks";
import { parseTaskImport, type ImportedTask } from "@/lib/tasks/import";

type Row = ImportedTask & { state: "pending" | "saved" | "check" };

export default function ImportTasksPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const fileVersion = useRef(0);
  const client = useQueryClient();
  async function read(file?: File) {
    if (!file || busy.current) return;
    const version = ++fileVersion.current;
    setError("");
    setRows([]);
    if (file.size > 1_000_000) {
      setError("Choose a file smaller than 1 MB.");
      return;
    }
    try {
      const contents = await file.text();
      if (version !== fileVersion.current) return;
      setRows(
        parseTaskImport(contents, file.name).map((task) => ({
          ...task,
          state: "pending",
        })),
      );
    } catch (cause) {
      if (version !== fileVersion.current) return;
      setError(cause instanceof Error ? cause.message : "Couldn't read this file.");
    }
  }
  async function importTasks() {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setError("");
    const next = rows.map((row) => ({ ...row }));
    try {
      for (const row of next) {
        if (row.state !== "pending") continue;
        try {
          await createTask({
            title: row.title,
            description: row.description,
            task_type: "personal",
          });
          row.state = "saved";
        } catch {
          row.state = "check";
          setError(
            `We couldn't confirm whether “${row.title}” was saved. Check Tasks before adding it manually. Remaining tasks have not been sent.`,
          );
          break;
        }
        setRows(next.map((item) => ({ ...item })));
      }
    } finally {
      setRows(next);
      setSaving(false);
      busy.current = false;
      void client.invalidateQueries({ queryKey: ["tasks"] });
      void client.invalidateQueries({ queryKey: ["search"] });
    }
  }
  const remaining = rows.filter((row) => row.state === "pending").length;
  const saved = rows.filter((row) => row.state === "saved").length;
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-5">
      <PageHeader
        title="Bring your tasks with you"
        description="Review your list before adding anything to Orovi."
      />
      <p className="text-sm text-muted-foreground">
        Choose a Todoist CSV export, a CSV with a title/content and optional description column, a
        plain text list (one task per line), or an Orovi JSON tasks export. This imports active task
        titles and descriptions; dates, recurrence, priorities, subtasks, and attachments are not
        imported. Existing tasks are kept. No AI is used.
      </p>
      <label className="grid gap-2 text-sm font-medium">
        Task file
        <input
          disabled={saving}
          type="file"
          accept=".csv,.txt,.json"
          onChange={(e) => void read(e.target.files?.[0])}
          className="rounded-lg border border-border p-3"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {rows.length > 0 && (
        <>
          <p role="status" className="text-sm">
            {saved} confirmed saved · {remaining} ready to import
          </p>
          <ul className="max-h-96 space-y-2 overflow-auto">
            {rows.map((row, i) => (
              <li key={i} className="rounded-lg border border-border p-3">
                <div className="flex justify-between gap-3">
                  <span>{row.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {row.state === "check"
                      ? "Check Tasks"
                      : row.state === "saved"
                        ? "Saved"
                        : "Ready"}
                  </span>
                </div>
                {row.description && (
                  <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                    {row.description}
                  </p>
                )}
              </li>
            ))}
          </ul>
          <Button disabled={saving || remaining === 0} onClick={() => void importTasks()}>
            {saving
              ? "Importing…"
              : saved || rows.some((row) => row.state === "check")
                ? `Import ${remaining} remaining tasks`
                : `Import ${remaining} tasks`}
          </Button>
        </>
      )}
      <Link href="/tasks" className="text-sm underline">
        Open tasks
      </Link>
    </div>
  );
}
