import { describe, expect, it } from "vitest";
import { parseTaskImport } from "@/lib/tasks/import";

describe("task migration", () => {
  it("reads Todoist CSV fields without importing section headings", () => {
    const text =
      'TYPE,CONTENT,DESCRIPTION\r\nsection,Work,\r\ntask,"Call, Jane","Bring ""notes""\nand agenda"';
    expect(parseTaskImport(text, "todoist.csv")).toEqual([
      { title: "Call, Jane", description: 'Bring "notes"\nand agenda' },
    ]);
  });
  it("imports active Orovi tasks without copying ownership or identity", () => {
    expect(
      parseTaskImport(
        JSON.stringify({
          tasks: [
            { id: "old", owner_id: "other", title: "Keep", status: "pending" },
            { title: "Done", status: "completed" },
          ],
        }),
        "orovi.json",
      ),
    ).toEqual([{ title: "Keep", description: null }]);
  });
  it("handles text lists, BOM, and empty lines", () => {
    expect(parseTaskImport("\uFEFFBuy milk\n\nPay bill\n", "tasks.txt")).toHaveLength(2);
  });
  it("rejects oversized batches and malformed fields before any writes", () => {
    expect(() => parseTaskImport("x".repeat(201), "tasks.txt")).toThrow("200 characters");
    expect(() => parseTaskImport(Array(101).fill("Task").join("\n"), "tasks.txt")).toThrow(
      "100 tasks",
    );
    expect(() => parseTaskImport('title\n"unfinished', "tasks.csv")).toThrow("unfinished");
    expect(() => parseTaskImport("{}", "tasks.json")).toThrow("tasks array");
  });
});
