import { redirect } from "next/navigation";
/** Legacy bookmarks open Orovi's single AI workspace. */
export default function LegacyAgentPage() {
  redirect("/ai");
}
