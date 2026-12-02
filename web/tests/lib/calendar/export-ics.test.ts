import { describe, expect, it } from "vitest";
import { exportCalendarIcs } from "@/lib/calendar/export-ics";
import type { CalendarEvent } from "@/lib/api/calendar";

const event: CalendarEvent = {
  id: "f0ec8c2d-9454-4d90-a700-2da91e9f8714",
  title: "Work, then review; notes",
  description: "First line\nSecond line",
  location: "Office",
  start_at: "2026-10-03T10:00:00-04:00",
  end_at: "2026-10-03T11:00:00-04:00",
  all_day: false,
  kind: "personal",
  source: "local",
  participants: [],
  has_conflict: false,
  tags: [],
};

describe("calendar export", () => {
  it("uses UTC, stable IDs, escaping, and CRLF", () => {
    const text = exportCalendarIcs([event], new Date("2026-10-03T12:00:00Z"));
    expect(text).toContain("DTSTART:20261003T140000Z\r\n");
    expect(text).toContain(`UID:${event.id}@orovi`);
    expect(text).toContain("SUMMARY:Work\\, then review\\; notes");
    expect(text).toContain("DESCRIPTION:First line\\nSecond line");
    expect(text).toContain("DTSTAMP:20261003T120000Z");
  });
  it("folds UTF-8 without corrupting Unicode or admitting property injection", () => {
    const title = "📚".repeat(60) + "\r\nBEGIN:VEVENT";
    const text = exportCalendarIcs([{ ...event, title }]);
    expect(text.split("BEGIN:VEVENT")).toHaveLength(3); // one event, one escaped text occurrence
    for (const line of text.split("\r\n"))
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    const unfolded = text.replace(/\r\n /g, "");
    expect(unfolded).toContain(`SUMMARY:${"📚".repeat(60)}\\nBEGIN:VEVENT`);
    expect(text.split("\r\n").filter((line) => line === "BEGIN:VEVENT")).toHaveLength(1);
  });
  it("uses exclusive dates for a single all-day event", () => {
    const text = exportCalendarIcs([{ ...event, all_day: true }]);
    expect(text).toMatch(/DTSTART;VALUE=DATE:20261003/);
    expect(text).toMatch(/DTEND;VALUE=DATE:20261004/);
  });
});
