import type { JournalEntry } from "@/lib/api/journal";
import type { TimelineArc } from "./types";

/**
 * Orovi — timeline arcs.
 *
 * Groups a flat stream of journal entries into chronological
 * "chapters" using a 4-day gap rule (per the goals/journal
 * calibration anchors). The derivation is deterministic and
 * titled with a tiny in-house heuristic: it picks the first
 * non-trivial keyword phrase from the entries' first sentences.
 *
 * Pure, with a per-arg memoizer so the timeline view doesn't
 * re-derive on every render.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const ARC_GAP_DAYS = 4;

function daysAgo(now: Date, iso: string | null | undefined): number | null {
  if (!iso) return null;
  const stamp = new Date(iso).getTime();
  if (Number.isNaN(stamp)) return null;
  return Math.floor((now.getTime() - stamp) / MS_PER_DAY);
}

function stableId(startsOn: string, endsOn: string): string {
  return `arc-${startsOn}-${endsOn}`;
}

const TITLE_KEYWORDS: [string, RegExp][] = [
  ["ship", /ship/i],
  ["launch", /launch/i],
  ["decision", /decision/i],
  ["focus", /focus/i],
  ["quiet", /quiet/i],
  ["reset", /reset/i],
  ["growth", /growth|growing/i],
  ["reading", /read|book|chapter/i],
  ["draft", /draft/i],
  ["iterate", /iterate/i],
];

function pickTitle(snippet: string): string {
  for (const [title, pattern] of TITLE_KEYWORDS) {
    if (pattern.test(snippet)) return capitalize(title);
  }
  return "Reflection arc";
}

function capitalize(s: string): string {
  return s.length === 0 ? s : (s[0] ?? "").toUpperCase() + s.slice(1);
}

function buildSummary(entries: JournalEntry[]): string {
  // Pull the first ~80 chars from each entry's first line and
  // join into a short chapter prose summary.
  const parts = entries
    .slice(0, 3)
    .map((entry) => entry.content.split("\n")[0]?.slice(0, 80) ?? "")
    .filter(Boolean);
  if (parts.length === 0) {
    return `${entries.length} entries — quiet chapter.`;
  }
  return parts.join(" ").trim();
}

/**
 * Group the entries into arcs. Arcs split when there is a gap of
 * more than `ARC_GAP_DAYS` between two consecutive entries
 * sorted by date.
 */
export function deriveTimeline(entries: JournalEntry[]): TimelineArc[] {
  if (entries.length === 0) return [];
  const sorted = entries
    .slice()
    .sort((a, b) =>
      new Date(a.entry_date).getTime() - new Date(b.entry_date).getTime(),
    );
  const arcs: TimelineArc[] = [];
  let bucket: JournalEntry[] = [sorted[0]!];

  for (let i = 1; i < sorted.length; i += 1) {
    const prev = sorted[i - 1]!;
    const next = sorted[i]!;
    const prevDays = daysAgo(new Date(next.entry_date), prev.entry_date);
    if (prevDays !== null && prevDays > ARC_GAP_DAYS) {
      arcs.push(buildArc(bucket));
      bucket = [];
    }
    bucket.push(next);
  }
  if (bucket.length > 0) arcs.push(buildArc(bucket));
  // Dashboards and timeline lists render newest-first. Reverse the
  // chronological order so `arcs[0]` is the chapter we're living
  // through right now and `arcs[arcs.length - 1]` is the oldest.
  return arcs.slice().reverse();
}

function buildArc(entries: JournalEntry[]): TimelineArc {
  const startsOn = entries[0]!.entry_date;
  const endsOn = entries[entries.length - 1]!.entry_date;
  const snippet = entries.map((entry) => entry.content.split("\n")[0] ?? "").join(" ");
  const title = pickTitle(snippet);
  return {
    id: stableId(startsOn, endsOn),
    title,
    starts_on: startsOn,
    ends_on: endsOn,
    entry_count: entries.length,
    summary: buildSummary(entries),
    entry_ids: entries.map((entry) => entry.id),
  };
}

/* ------------------------------------------------------------------ */
/* Tiny per-arg memoizer — inline so the module has no cross-pillar    */
/* dependency for what is essentially a (cacheKeyFn, compute) helper.  */
/* Cache key is the sorted (id + entry_date) tuple string.              */
/* ------------------------------------------------------------------ */

type KeyFn<T> = (input: T) => string;

function memoTimeline(compute: (input: JournalEntry[]) => TimelineArc[], key: KeyFn<JournalEntry[]>) {
  const cache = new WeakMap<JournalEntry[], { key: string; value: TimelineArc[] }>();
  return (input: JournalEntry[]): TimelineArc[] => {
    const cacheKey = key(input);
    const hit = cache.get(input);
    if (hit && hit.key === cacheKey) return hit.value;
    const value = compute(input);
    cache.set(input, { key: cacheKey, value });
    return value;
  };
}

export const deriveTimelineMemoized = memoTimeline(deriveTimeline, (entries) => {
  return entries
    .slice()
    .sort((a, b) => new Date(a.entry_date).getTime() - new Date(b.entry_date).getTime())
    .map((entry) => `${entry.id}:${entry.entry_date}`)
    .join("|");
});

export const __testables = {
  deriveTimeline,
  deriveTimelineMemoized,
  ARC_GAP_DAYS,
};
