/** Only these labels can leave the browser; raw campaign values and URLs are never logged. */
export const BETA_SOURCES = [
  "instagram",
  "tiktok",
  "youtube",
  "reddit",
  "producthunt",
  "indiehackers",
  "alternativeto",
  "betabound",
  "discord",
  "other",
] as const;
export type BetaSource = (typeof BETA_SOURCES)[number];

const referrerSources: [string, BetaSource][] = [
  ["instagram.com", "instagram"],
  ["tiktok.com", "tiktok"],
  ["youtube.com", "youtube"],
  ["youtu.be", "youtube"],
  ["reddit.com", "reddit"],
  ["producthunt.com", "producthunt"],
  ["indiehackers.com", "indiehackers"],
  ["alternativeto.net", "alternativeto"],
  ["betabound.com", "betabound"],
  ["discord.com", "discord"],
];

export function betaSource(search: string, referrer: string): BetaSource {
  const campaign = new URLSearchParams(search).get("utm_source")?.toLowerCase();
  if (BETA_SOURCES.some((source) => source === campaign)) return campaign as BetaSource;
  try {
    const hostname = new URL(referrer).hostname;
    return (
      referrerSources.find(
        ([domain]) => hostname === domain || hostname.endsWith(`.${domain}`),
      )?.[1] ?? "other"
    );
  } catch {
    return "other";
  }
}
