import { expect, it } from "vitest";
import { exportText } from "@/app/(app)/settings/trust/components/export-data-section";
import type { DataExport } from "@/lib/api/privacy";

it("downloads actual records rather than an export label", () => {
  const item = {
    format: "json",
    content: { tasks: [{ title: "Real task" }], records: [] },
  } as unknown as DataExport;
  expect(JSON.parse(exportText(item))).toEqual(item.content);
});
it("rejects an export without content", () => {
  expect(() => exportText({ format: "json" } as DataExport)).toThrow("no downloadable records");
});
