export interface ImportedTask {
  title: string;
  description: string | null;
}

// Handles quoted fields, escaped quotes, and embedded newlines in CSV exports.
function csvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [],
    field = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === "," && !quoted) {
      row.push(field);
      field = "";
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (quoted) throw new Error("The CSV has an unfinished quoted field.");
  row.push(field);
  if (row.some((value) => value.trim())) rows.push(row);
  return rows;
}

export function parseTaskImport(text: string, filename: string): ImportedTask[] {
  if (text.length > 1_000_000) throw new Error("Choose a file smaller than 1 MB.");
  let candidates: unknown[];
  const clean = text.replace(/^\uFEFF/, "").trim();
  if (!clean) throw new Error("This file is empty.");
  if (/\.json$/i.test(filename)) {
    const data = JSON.parse(clean);
    candidates = Array.isArray(data) ? data : data.tasks;
    if (!Array.isArray(candidates))
      throw new Error("JSON must contain a tasks array or be an array of tasks.");
    candidates = candidates.filter(
      (item) =>
        item &&
        typeof item === "object" &&
        !("deleted_at" in item && item.deleted_at) &&
        !("status" in item && ["completed", "archived"].includes(String(item.status))),
    );
  } else if (/\.csv$/i.test(filename)) {
    const rows = csvRows(clean);
    const headers = rows.shift()!.map((header) => header.trim().toLowerCase());
    const title = headers.findIndex((header) =>
      ["title", "content", "task", "name"].includes(header),
    );
    const description = headers.indexOf("description");
    const type = headers.indexOf("type");
    const status = headers.indexOf("status");
    const deleted = headers.indexOf("deleted_at");
    if (title < 0)
      throw new Error("CSV needs a title or content column (including Todoist exports).");
    candidates = rows
      .filter((row) => type < 0 || row[type]?.trim().toLowerCase() === "task")
      .filter(
        (row) =>
          status < 0 ||
          !["completed", "archived"].includes(row[status]?.trim().toLowerCase() ?? ""),
      )
      .filter((row) => deleted < 0 || !row[deleted]?.trim())
      .map((row) => ({
        title: row[title],
        description: description >= 0 ? row[description] : null,
      }));
  } else if (/\.txt$/i.test(filename)) {
    candidates = clean.split(/\r?\n/).map((title) => ({ title, description: null }));
  } else throw new Error("Choose a CSV, TXT, or JSON file.");
  const tasks: ImportedTask[] = candidates
    .map((candidate) => {
      if (!candidate || typeof candidate !== "object")
        throw new Error("Every task must be an object with a title.");
      const item = candidate as Record<string, unknown>;
      if (typeof item.title !== "string") throw new Error("Every task needs a text title.");
      const title = item.title.trim();
      if (title.length > 200)
        throw new Error("A task title is longer than 200 characters. Shorten it before importing.");
      const description = typeof item.description === "string" ? item.description.trim() : "";
      if (description.length > 10000)
        throw new Error("A description is longer than 10,000 characters.");
      return { title, description: description || null };
    })
    .filter((task) => task.title.length > 0);
  if (!tasks.length) throw new Error("No active tasks were found.");
  if (tasks.length > 100)
    throw new Error("Import up to 100 tasks at a time. Split this file into smaller batches.");
  return tasks;
}
