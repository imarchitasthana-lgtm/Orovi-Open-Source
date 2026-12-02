import { describe, expect, it } from "vitest";
import { tasksCsv } from "@/lib/tasks/export-csv";
import type { Task } from "@/lib/api/tasks";
import { parseTaskImport } from "@/lib/tasks/import";

describe("portable task CSV", () => {
  it("preserves quotes and multiline descriptions and can import active task text", () => {
    const task = {
      id: "one",
      title: 'Call, "Jane"',
      description: "Bring notes\nand agenda",
      status: "pending",
      subtasks: [{ title: "Step" }],
      dependency_ids: ["two"],
    } as unknown as Task;
    const csv = tasksCsv([task]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"Call, ""Jane"""');
    expect(csv).toContain('"[{""title"":""Step""}]"');
    expect(parseTaskImport(csv, "tasks.csv")).toEqual([
      { title: task.title, description: task.description },
    ]);
  });
  it("makes formula-like text safe to open in spreadsheets", () => {
    for (const title of [
      '=HYPERLINK("https://example.org")',
      "+formula",
      "-formula",
      "@formula",
      "\t=formula",
      "  =formula",
    ]) {
      expect(tasksCsv([{ title } as Task])).toContain(`"'${title.replaceAll('"', '""')}"`);
    }
  });
});
