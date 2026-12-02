import { redirect } from "next/navigation";

/**
 * /settings — control center entry.
 *
 * Opens on the new Overview (dashboard) instead of the legacy
 * profile category. The Overview answers "what does Orovi know
 * about me right now?" in one screenshot; everything below it
 * is one click away.
 */
export default function SettingsIndexPage(): never {
  redirect("/settings/home");
}
