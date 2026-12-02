import { describe, expect, it } from "vitest";

import { deriveCommandMode } from "@/lib/search";
import { __testables } from "@/lib/search/derive-command-mode";

const internals = { deriveCommandMode };

describe("deriveCommandMode", () => {
  it("returns search intent with raw trim when query is empty", () => {
    const intent = deriveCommandMode("");
    expect(intent.kind).toBe("search");
    if (intent.kind === "search") {
      expect(intent.query).toBe("");
      expect(intent.tag_filters).toEqual([]);
      expect(intent.kind_filters).toEqual([]);
    }
  });

  it("parses `>create task` as action intent", () => {
    const intent = deriveCommandMode(">create task");
    expect(intent.kind).toBe("action");
    if (intent.kind === "action") {
      expect(intent.verb).toBe("create task");
    }
  });

  it("parses `?Summarize my journal` as ai-summarize intent", () => {
    const intent = deriveCommandMode("?Summarize my journal");
    expect(intent.kind).toBe("ai-summarize");
    if (intent.kind === "ai-summarize") {
      expect(intent.question).toBe("Summarize my journal");
    }
  });

  it("parses `/tasks` as search with route kind_filter", () => {
    const intent = deriveCommandMode("/tasks");
    expect(intent.kind).toBe("search");
    if (intent.kind === "search") {
      expect(intent.kind_filters).toEqual(["route"]);
      expect(intent.query).toBe("tasks");
    }
  });

  it("parses plain text as search intent", () => {
    const intent = deriveCommandMode("tasks about AI");
    expect(intent.kind).toBe("search");
    if (intent.kind === "search") {
      expect(intent.query).toBe("tasks about AI");
      expect(intent.tag_filters).toEqual([]);
      expect(intent.kind_filters).toEqual([]);
    }
  });

  it("parses `#focus` as search with tag filter (lowercased)", () => {
    const intent = deriveCommandMode("#Focus");
    expect(intent.kind).toBe("search");
    if (intent.kind === "search") {
      expect(intent.tag_filters).toEqual(["focus"]);
      expect(intent.query).toBe("Focus");
    }
  });

  it("falls through unknown prefix to search intent", () => {
    // E.g. emoticon or punctuation — keep omnibar calm.
    const intent = deriveCommandMode("@#tasks");
    expect(intent.kind).toBe("search");
    if (intent.kind === "search") {
      // `@` IS a recognized prefix; `#tasks` is the entity scope.
      // Since no label matches `#tasks`, kind_filters=[] and the
      // trailing query is empty (the parser consumed the token
      // as the scope head).
      expect(intent.query).toBe("");
      expect(intent.kind_filters).toEqual([]);
    }
  });

  it("strips exact role tokens before passing canonical query", () => {
    const intent = internals.deriveCommandMode(">   ");
    expect(intent.kind).toBe("action");
    if (intent.kind === "action") {
      expect(intent.verb).toBe("");
    }
  });
});

void __testables;
