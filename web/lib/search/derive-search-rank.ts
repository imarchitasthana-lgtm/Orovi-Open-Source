import type { SearchHit } from "@/lib/api/search";

import type { CommandMatch, CommandResult, SearchIntent, SearchableKind } from "./types";
import {
  SEARCH_HIT_CATEGORY_TO_KIND,
  SEARCH_RANK_WEIGHTS,
  SEARCH_RANK_RECENCY_HALF_LIFE_DAYS,
  SEARCH_RANK_MIN_SCORE,
} from "./types";
import { deriveCommandMode } from "./derive-command-mode";

/**
 * Orovi — search ranker + projector.
 *
 * Pure, deterministic. Takes the upstream `SearchHit[]` (or any
 * shape that carries title / subtitle / preview / category /
 * breadcrumbs), re-ranks by field-weighted scoring + recency
 * decay, and projects each hit into a `CommandResult` with the
 * intelligence layer's metadata (kind, score, last_used_at,
 * match diagnostic).
 *
 * Calibration anchors (matched by tests):
 *   fields weighted   — title 0.45, subtitle 0.25, preview 0.15,
 *                       category 0.05, breadcrumbs 0.10.
 *   recency decay     — half-life 14 days; minimum clamp 0.5
 *                       so very old items still rank if the query
 *                       matches.
 *   intent inference  — when the caller doesn't pre-derive an
 *                       intent, we call `deriveCommandMode(query)`
 *                       internally so prefix tokens (`@`, `#`,
 *                       `>`, `?`, `/`) are still respected.
 *   intent boost      — `?` mode adds a +0.10 nudge toward AI
 *                       answer-eligible sources; `>` mode nudges
 *                       toward commands/route kinds. The boost
 *                       only applies AFTER the per-intent kind
 *                       filter, so it only nudges within scope.
 *   strict kind filter — when the intent pins a kind scope via
 *                       `SearchIntent.kind_filters`, hits outside
 *                       the scope are dropped before scoring so
 *                       `@tasks` actually excludes journals.
 *   result cap        — 12 items so the answer card has room.
 *   minimum score     — drop any result below MIN_SCORE.
 *   tiebreak          — score desc, then last_used_at desc.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MAX_RESULTS = 12;

export function deriveSearchRank(
  hits: SearchHit[],
  query: string,
  now: Date,
  intent?: SearchIntent,
): CommandResult[] {
  // Caller may pre-derive the intent (e.g. from outside the
  // palette) — but if they only pass the raw query, we infer the
  // prefix-token intent here so `@<scope> <query>` actually filters.
  const effectiveIntent = intent ?? deriveCommandMode(query);
  const terms = tokenize(query);
  const scored: Array<{ hit: SearchHit; score: number; match: CommandMatch | null }> = [];

  const scopedKinds =
    effectiveIntent?.kind === "search" && effectiveIntent.kind_filters.length > 0
      ? effectiveIntent.kind_filters
      : null;

  for (const hit of hits) {
    // Strict kind-scope filter. When the intent pins a kind scope,
    // we drop hits outside the scope entirely (boost-only was not
    // enough — both hits would still pass MIN_SCORE and both would
    // surface in the result, just with different boosts).
    if (scopedKinds !== null) {
      const hitKind = SEARCH_HIT_CATEGORY_TO_KIND[hit.category] ?? "route";
      if (!scopedKinds.includes(hitKind)) {
        continue;
      }
    }

    const { score, match } = scoreHit(hit, terms, now);
    if (score < SEARCH_RANK_MIN_SCORE) continue;
    scored.push({
      hit,
      score: clampScore(score * intentBoost(effectiveIntent, hit)),
      match,
    });
  }

  scored.sort((a, b) => {
    if (a.score !== b.score) return b.score - a.score;
    const aMs = a.hit.lastUpdated ? new Date(a.hit.lastUpdated).getTime() : 0;
    const bMs = b.hit.lastUpdated ? new Date(b.hit.lastUpdated).getTime() : 0;
    return bMs - aMs;
  });

  return scored.slice(0, MAX_RESULTS).map(({ hit, score, match }) =>
    projectToCommandResult(hit, score, match),
  );
}

function tokenize(query: string): string[] {
  return query
    .trim()
    .toLowerCase()
    .split(/[\s,]+/)
    .filter((t) => t.length > 0);
}

function scoreHit(
  hit: SearchHit,
  terms: string[],
  now: Date,
): { score: number; match: CommandMatch | null } {
  if (terms.length === 0) return { score: 0, match: null };
  let score = 0;
  let bestMatch: CommandMatch | null = null;
  let bestContribution = 0;

  for (const term of terms) {
    const titleContribution = contribution(hit.title.toLowerCase(), term, 2.0);
    const subtitleContribution = contribution((hit.subtitle ?? "").toLowerCase(), term, 1.0);
    const previewContribution = contribution((hit.preview ?? "").toLowerCase(), term, 0.6);
    const categoryContribution = contribution(hit.category.toLowerCase(), term, 0.4);
    const breadcrumbsContribution = contribution(
      (hit.breadcrumbs ?? []).join(" ").toLowerCase(),
      term,
      1.0,
    );

    // Per-field scores are NOT clamped to 1 — that lets an exact title match
    // (anchor 2.0) outrank a prefix match (anchor 1.4). The final clampScore
    // guards the overall sum so totals stay bounded 0..1.
    const total =
      SEARCH_RANK_WEIGHTS.title * titleContribution +
      SEARCH_RANK_WEIGHTS.subtitle * subtitleContribution +
      SEARCH_RANK_WEIGHTS.preview * previewContribution +
      SEARCH_RANK_WEIGHTS.category * categoryContribution +
      SEARCH_RANK_WEIGHTS.breadcrumbs * breadcrumbsContribution;

    score += total;

    if (titleContribution > 0 && SEARCH_RANK_WEIGHTS.title > bestContribution) {
      bestContribution = SEARCH_RANK_WEIGHTS.title;
      bestMatch = { field: "title", term, score_contribution: titleContribution };
    } else if (subtitleContribution > 0 && SEARCH_RANK_WEIGHTS.subtitle > bestContribution) {
      bestContribution = SEARCH_RANK_WEIGHTS.subtitle;
      bestMatch = { field: "subtitle", term, score_contribution: subtitleContribution };
    } else if (previewContribution > 0 && SEARCH_RANK_WEIGHTS.preview > bestContribution) {
      bestContribution = SEARCH_RANK_WEIGHTS.preview;
      bestMatch = { field: "preview", term, score_contribution: previewContribution };
    } else if (breadcrumbsContribution > 0) {
      bestContribution = SEARCH_RANK_WEIGHTS.breadcrumbs;
      bestMatch = { field: "breadcrumbs", term, score_contribution: breadcrumbsContribution };
    }
  }

  // Normalize by term count so a 1-term query doesn't underweight
  // vs a 3-term query.
  score = score / terms.length;

  // Recency decay — the half-life passes every 14 days, clamped at 0.5.
  const lastUsedMs = hit.lastUpdated ? new Date(hit.lastUpdated).getTime() : null;
  let recency = 1;
  if (lastUsedMs !== null && !Number.isNaN(lastUsedMs)) {
    const ageDays = Math.max(0, (now.getTime() - lastUsedMs) / MS_PER_DAY);
    const decay = Math.pow(0.5, ageDays / SEARCH_RANK_RECENCY_HALF_LIFE_DAYS);
    recency = Math.max(0.5, decay);
  }
  score = score * recency;

  return { score: Math.round(Math.min(1, score) * 100) / 100, match: bestMatch };
}

function contribution(haystack: string, term: string, anchorWeight: number): number {
  if (!term) return 0;
  if (haystack === term) return anchorWeight;
  if (haystack.startsWith(term)) return anchorWeight * 0.7;
  if (haystack.includes(term)) return 1;
  return 0;
}

function intentBoost(intent: SearchIntent | undefined, hit: SearchHit): number {
  if (!intent) return 1;
  if (intent.kind === "ai-summarize") {
    return hit.preview && hit.preview.length > 30 ? 1.1 : 1.0;
  }
  if (intent.kind === "action") {
    const kind = SEARCH_HIT_CATEGORY_TO_KIND[hit.category] ?? "route";
    return kind === "action" || kind === "route" ? 1.15 : 1.0;
  }
  return 1;
}

function clampScore(score: number): number {
  return Math.min(1, Math.max(0, score));
}

function projectToCommandResult(
  hit: SearchHit,
  score: number,
  match: CommandMatch | null,
): CommandResult {
  return {
    ...hit,
    kind: SEARCH_HIT_CATEGORY_TO_KIND[hit.category] ?? "route",
    score,
    last_used_at: hit.lastUpdated ? new Date(hit.lastUpdated) : null,
    match: match ?? undefined,
  };
}

export const __testables = {
  deriveSearchRank,
  MAX_RESULTS,
};
