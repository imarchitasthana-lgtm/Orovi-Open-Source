/** Only explicitly supported in-app destinations may follow sign-in. */
export function loginDestination(search: string): "/feedback-lab" | "/dashboard" {
  return new URLSearchParams(search).get("next") === "/feedback-lab" ? "/feedback-lab" : "/dashboard";
}
