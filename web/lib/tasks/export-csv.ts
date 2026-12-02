import type { Task } from "@/lib/api/tasks";

// Quoting protects CSV structure; the leading apostrophe protects spreadsheet formulas.
function cell(value: unknown): string {
  let text = value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  if (/^[\s]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}
export function tasksCsv(tasks: Task[]): string {
  const headers = [
    "id",
    "title",
    "description",
    "status",
    "priority",
    "task_type",
    "deadline",
    "estimated_minutes",
    "recurrence_freq",
    "recurrence_timezone",
    "completed_at",
    "created_at",
    "subtasks",
    "dependency_ids",
  ] as const;
  return (
    "\uFEFF" +
    [
      headers.map(cell).join(","),
      ...tasks.map((task) => headers.map((key) => cell(task[key])).join(",")),
    ].join("\r\n") +
    "\r\n"
  );
}
export function downloadTasksCsv(tasks: Task[]) {
  const url = URL.createObjectURL(new Blob([tasksCsv(tasks)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `orovi-tasks-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
