import type { Task } from "@/lib/api/tasks";

/**
 * Orovi — energy classification.
 *
 * The user spec asks for a six-tier energy system (Deep Focus,
 * Creative, Quick Win, Admin, Learning, Errands) plus the AI
 * recommendation rule: "recommend tasks based on available time
 * AND mental energy."
 *
 * Two pieces here:
 *   1. `EnergyClass` enum + `inferEnergy(task)` heuristic that
 *      classifies a task from its title/deadline/estimate signals.
 *      (The backend owns the official field on Task; until it
 *      ships, the client-side guess is what the chip shows.)
 *   2. `recommendByEnergy(tasks, timeOfDay)` — picks the best task
 *      for the user's current capacity.
 *
 * The pure functions form the substrate the design-system chip
 * consumes; UI lives in `web/components/task/energy-chip.tsx`.
 */

export const ENERGY_CLASSES = [
  "deep_focus",
  "creative",
  "quick_win",
  "admin",
  "learning",
  "errands",
] as const;

export type EnergyClass = (typeof ENERGY_CLASSES)[number];

export type TimeBand = "morning" | "midday" | "afternoon" | "evening";

const ENERGY_KEYWORDS: Record<EnergyClass, RegExp[]> = {
  deep_focus: [/\bdeep\b/i, /\bfocus\b/i, /\bdeeply\b/i, /\bwrite\b/i, /\bbuild\b/i],
  creative: [/\bcreate\b/i, /\bdesign\b/i, /\brainstorm\b/i, /\bsketch\b/i, /\bdraft\b/i],
  quick_win: [/\bquick\b/i, /\btiny\b/i, /\bsmall\b/i],
  admin: [/\badmin\b/i, /\binvoice\b/i, /\bpaperwork\b/i, /\bemail\b/i],
  learning: [/\blearn\b/i, /\bstudy\b/i, /\bread\b/i, /\bresearch\b/i, /\bmemorize\b/i],
  errands: [/\berrand\b/i, /\bgrocery\b/i, /\bpickup\b/i, /\bdrop off\b/i, /\bcall\b/i],
};

/**
 * Infer a task's energy class from its free-text title, estimated
 * duration, and deadline proximity. Returns `null` when signals are
 * too ambiguous to guess.
 *
 * The duration boundaries align with the intelligent-views spec:
 * anything under 25 minutes closes out as a quick win, anything over
 * 60 minutes is deep focus, and the gap is left to keyword inference.
 */
export function inferEnergy(task: Task): EnergyClass | null {
  const haystack = `${task.title} ${task.description ?? ""}`.toLowerCase();

  // Estimate-based signal wins over keyword when present.
  if (task.estimated_minutes !== null && task.estimated_minutes > 0) {
    if (task.estimated_minutes < 25) return "quick_win";
    if (task.estimated_minutes >= 60) return "deep_focus";
  }

  // Keyword scan in declared order so the first match wins — the
  // ordering of ENERGY_CLASSES is intentional.
  for (const cls of ENERGY_CLASSES) {
    const patterns = ENERGY_KEYWORDS[cls];
    if (patterns.some((pattern) => pattern.test(haystack))) {
      return cls;
    }
  }

  return null;
}

/**
 * Map a 24h clock value to a coarse time band the energy matcher
 * uses to choose tasks that suit the user's capacity.
 */
export function timeBandFromHour(hour: number): TimeBand {
  if (hour < 9) return "morning";
  if (hour < 13) return "midday";
  if (hour < 17) return "afternoon";
  return "evening";
}

/**
 * Tasks that fit each time band's typical cognitive capacity.
 *
 *   morning   → deep_focus, learning, creative (cognition peaks)
 *   midday    → admin, errands (overhead-friendly)
 *   afternoon → creative, learning (recoverable effort)
 *   evening   → quick_win, admin, errands (light close to day)
 *
 * The recommendation always filters tasks to "open" — never
 * recommends a completed or archived task.
 */
const TIME_PREFERENCE: Record<TimeBand, ReadonlyArray<EnergyClass>> = {
  morning: ["deep_focus", "learning", "creative", "admin", "errands", "quick_win"],
  midday: ["admin", "errands", "quick_win", "creative", "learning", "deep_focus"],
  afternoon: ["creative", "learning", "admin", "deep_focus", "errands", "quick_win"],
  evening: ["quick_win", "admin", "errands", "learning", "creative", "deep_focus"],
};

const isOpen = (task: Task): boolean =>
  task.status === "pending" || task.status === "in_progress";

/**
 * Pick the highest-priority open task that fits the user's current
 * time band. Tasks without an inferred energy class are treated as
 * `quick_win` so they always have a slot.
 */
export function recommendByEnergy(
  tasks: Task[],
  band: TimeBand,
): Task | null {
  const ranked = tasks
    .filter(isOpen)
    .map((task) => ({
      task,
      energy: inferEnergy(task) ?? "quick_win",
    }))
    .filter((entry) => TIME_PREFERENCE[band].includes(entry.energy))
    .sort((a, b) => {
      const aIdx = TIME_PREFERENCE[band].indexOf(a.energy);
      const bIdx = TIME_PREFERENCE[band].indexOf(b.energy);
      if (aIdx !== bIdx) return aIdx - bIdx;
      // Tie-break 1: tasks with an explicit estimate beat ambiguous
      // ones, so the recommendation grounds itself in real data rather
      // than defaulting to the lowest band.
      const aHasEstimate = a.task.estimated_minutes !== null;
      const bHasEstimate = b.task.estimated_minutes !== null;
      if (aHasEstimate !== bHasEstimate) return aHasEstimate ? -1 : 1;
      // Tie-break 2: deadline sooner ⇒ ranks higher.
      const aT = a.task.deadline ? new Date(a.task.deadline).getTime() : Infinity;
      const bT = b.task.deadline ? new Date(b.task.deadline).getTime() : Infinity;
      if (aT !== bT) return aT - bT;
      return a.task.title.localeCompare(b.task.title);
    });

  return ranked[0]?.task ?? null;
}

/**
 * Exposed for tests + the chip component so consumers don't refetch.
 */
export const __testables = {
  ENERGY_CLASSES,
  ENERGY_KEYWORDS,
  TIME_PREFERENCE,
};
