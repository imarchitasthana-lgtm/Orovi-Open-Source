import type { QuickAction, CommandResult } from "./types";
import type { SearchIntent, SearchState } from "./types";

/**
 * Orovi — search state composer.
 *
 * Pure, deterministic. Centralizes the palette's state-machine so
 * the UI composite renders one branch and never has to reason
 * about loading / data / error tuples.
 *
 * Branches (matched by tests):
 *   idle              — query empty. recent_queries + pinned + quick_actions.
 *   searching         — query non-empty while async fetch is in flight.
 *   results           — query non-empty with results. intent pinned.
 *   ai_summarizing    — query in `?` mode while answer is in flight.
 *   ai_answer         — query in `?` mode with a `CommandAnswer`.
 *   no_results        — query non-empty with no matches. create_actions
 *                       surfaces "Create [query]" verbs.
 *   error             — backend / hook failure with a message.
 */

interface IdleInput {
  recent_queries: string[];
  pinned: CommandResult[];
  quick_actions: QuickAction[];
}

interface SearchingInput {
  query: string;
}

interface ResultsInput {
  query: string;
  intent: SearchIntent;
  results: CommandResult[];
}

interface AISummarizingInput {
  query: string;
}

interface AIAnswerInput {
  query: string;
  answer: import("./types").CommandAnswer;
}

interface NoResultsInput {
  query: string;
  intent: SearchIntent;
  create_actions: QuickAction[];
}

interface ErrorInput {
  query: string;
  message: string;
}

export type SearchStateInput =
  | ({ kind: "idle" } & IdleInput)
  | ({ kind: "searching" } & SearchingInput)
  | ({ kind: "results" } & ResultsInput)
  | ({ kind: "ai_summarizing" } & AISummarizingInput)
  | ({ kind: "ai_answer" } & AIAnswerInput)
  | ({ kind: "no_results" } & NoResultsInput)
  | ({ kind: "error" } & ErrorInput);

export function deriveSearchState(input: SearchStateInput): SearchState {
  switch (input.kind) {
    case "idle":
      return {
        kind: "idle",
        recent_queries: input.recent_queries.slice(0, 5),
        pinned: input.pinned.slice(0, 4),
        quick_actions: input.quick_actions.slice(0, 6),
      };
    case "searching":
      return { kind: "searching", query: input.query };
    case "results":
      return {
        kind: "results",
        query: input.query,
        intent: input.intent,
        results: input.results.slice(0, 12),
        total: input.results.length,
      };
    case "ai_summarizing":
      return { kind: "ai_summarizing", query: input.query };
    case "ai_answer":
      return { kind: "ai_answer", answer: input.answer };
    case "no_results":
      return {
        kind: "no_results",
        query: input.query,
        intent: input.intent,
        create_actions: input.create_actions.slice(0, 4),
      };
    case "error":
      return { kind: "error", query: input.query, message: input.message };
  }
}

export const __testables = {
  deriveSearchState,
};
