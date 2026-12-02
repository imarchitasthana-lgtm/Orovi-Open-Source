import type { CalendarEvent } from "@/lib/api/calendar";

const escapeText = (value: string) =>
  value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
const stamp = (value: string | Date) =>
  new Date(value)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
const localDay = (value: string) => {
  const date = new Date(value);
  return `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
};

/** Fold by UTF-8 octets without splitting a Unicode code point (RFC 5545). */
function fold(line: string): string {
  const encoder = new TextEncoder();
  let result = "",
    bytes = 0;
  for (const character of line) {
    const length = encoder.encode(character).length;
    if (bytes + length > 75) {
      result += "\r\n ";
      bytes = 1;
    }
    result += character;
    bytes += length;
  }
  return result;
}

/** Export loaded events as a one-time snapshot, without sending data to a provider. */
export function exportCalendarIcs(events: CalendarEvent[], now = new Date()): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Orovi//Calendar//EN",
    "CALSCALE:GREGORIAN",
  ];
  for (const event of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${event.id}@orovi`,
      `DTSTAMP:${stamp(now)}`,
      `SUMMARY:${escapeText(event.title)}`,
    );
    if (event.all_day) {
      const start = localDay(event.start_at);
      let end = localDay(event.end_at);
      if (end <= start) {
        const next = new Date(event.start_at);
        next.setDate(next.getDate() + 1);
        end = localDay(next.toISOString());
      }
      lines.push(`DTSTART;VALUE=DATE:${start}`, `DTEND;VALUE=DATE:${end}`);
    } else {
      lines.push(`DTSTART:${stamp(event.start_at)}`, `DTEND:${stamp(event.end_at)}`);
    }
    if (event.description) lines.push(`DESCRIPTION:${escapeText(event.description)}`);
    if (event.location) lines.push(`LOCATION:${escapeText(event.location)}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function downloadCalendarIcs(events: CalendarEvent[]): void {
  const url = URL.createObjectURL(
    new Blob([exportCalendarIcs(events)], { type: "text/calendar;charset=utf-8" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "orovi-calendar.ics";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
