import { redirect } from "next/navigation";

/**
 * `/calendar/focus` — the focus-session flow lives at `/focus`.
 *
 * Protected focus sessions are a real, shipped feature (timer,
 * plan, history — backed by the hub's focus_sessions API), so this
 * legacy path forwards instead of pretending the feature is
 * "coming soon".
 */
export default function CalendarFocusPage() {
  redirect("/focus/start");
}
