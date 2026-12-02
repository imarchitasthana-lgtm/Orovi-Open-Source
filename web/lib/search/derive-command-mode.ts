import type { SearchIntent, SearchableKind } from "./types";
import { SEARCH_HIT_CATEGORY_TO_KIND } from "./types";

/**
 * Orovi — command mode parser.
 *
 * Pure, deterministic. Maps a raw omnibar string into the
 * `SearchIntent` discriminated union. Recognized prefix tokens:
 *
 *   `>` — action mode. Strips the prefix; the remainder is the
 *          verb (e.g. `>create task`). The palette then matches
 *          against quick actions.
 *   `?` — AI summary mode. Strips the prefix; the remainder is the
 *          question Orovi should answer.
 *   `@` — entity / person / project scope. Strips the prefix and
 *          records the next token as a kind filter for search mode.
 *   `#` — tag scope. Strips the prefix and records the next token
 *          as a tag filter for search mode.
 *   `/` — section scope. Strips the prefix and locks the kind
 *          filter to "route".
 *   anything else — search by content (kind="search").
 *
 * The parser never throws; unknown prefixes fall through to a
 * plain search intent so the omnibar stays calm.
 */

export function deriveCommandMode(raw: string): SearchIntent {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return {
      kind: "search",
      raw: "",
      query: "",
      tag_filters: [],
      kind_filters: [],
    };
  }

  const first = trimmed.charAt(0);
  if (first === ">") {
    const verb = trimmed.slice(1).trim();
    return { kind: "action", verb };
  }
  if (first === "?") {
    const question = trimmed.slice(1).trim();
    return { kind: "ai-summarize", question };
  }
  if (first === "@") {
    // `@<entity> ...` — first whitespace-delimited token is the entity
    // scope (e.g. `tasks`, `journal`); everything after it is the user
    // query. If the token isn't a recognized kind label, the omnibar
    // falls through with no kind filter so search still works.
    const rest = trimmed.slice(1).trim();
    const tokens = rest.split(/\s+/);
    const entityToken = tokens[0] ?? "";
    const query = tokens.slice(1).join(" ");
    return {
      kind: "search",
      raw: trimmed,
      query,
      tag_filters: [],
      kind_filters: inferKindFromEntity(entityToken),
    };
  }
  if (first === "#") {
    const tag = trimmed.slice(1).trim();
    return {
      kind: "search",
      raw: trimmed,
      query: tag,
      tag_filters: tag.length > 0 ? [tag.toLowerCase()] : [],
      kind_filters: [],
    };
  }
  if (first === "/") {
    const rest = trimmed.slice(1).trim();
    return {
      kind: "search",
      raw: trimmed,
      query: rest,
      tag_filters: [],
      kind_filters: ["route"],
    };
  }

  return {
    kind: "search",
    raw: trimmed,
    query: trimmed,
    tag_filters: [],
    kind_filters: [],
  };
}

function inferKindFromEntity(token: string): SearchableKind[] {
  if (token.length === 0) return [];
  const lower = token.toLowerCase();
  for (const [label, kind] of Object.entries(SEARCH_HIT_CATEGORY_TO_KIND)) {
    if (label.toLowerCase() === lower) return [kind];
  }
  return [];
}

export const __testables = {
  deriveCommandMode,
};
