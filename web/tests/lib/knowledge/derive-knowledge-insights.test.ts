import { describe, expect, it } from "vitest";

import {
  deriveKnowledgeInsights,
  KNOWLEDGE_FIXTURE_NOW,
  SAMPLE_NOTES,
  SAMPLE_COLLECTIONS,
  type Collection,
  type Note,
} from "@/lib/knowledge";

function makeNote(partial: Partial<Note> & { id: string; tags: string[] }): Note {
  return {
    id: partial.id,
    owner_id: "00000000-0000-4000-8000-000000000001",
    household_id: "00000000-0000-4000-8000-000000000002",
    title: partial.title ?? partial.id,
    body: partial.body ?? "",
    format: partial.format ?? "text",
    tags: partial.tags,
    collection_id: partial.collection_id ?? null,
    created_at: partial.created_at ?? KNOWLEDGE_FIXTURE_NOW.toISOString(),
    updated_at: partial.updated_at ?? KNOWLEDGE_FIXTURE_NOW.toISOString(),
    last_viewed_at: partial.last_viewed_at ?? null,
    related_note_ids: [],
    related_goal_ids: [],
    related_task_ids: [],
    related_journal_ids: [],
  };
}

const NO_COLLECTIONS: Collection[] = [];

describe("deriveKnowledgeInsights", () => {
  it("returns no insights for empty input", () => {
    expect(deriveKnowledgeInsights([], [], KNOWLEDGE_FIXTURE_NOW)).toEqual([]);
  });

  it("surfaces an orphan insight when any note is un-tagged AND un-homed", () => {
    const orphan = makeNote({ id: "orphan", tags: [] });
    const tagged = makeNote({
      id: "tagged",
      tags: ["x"],
      collection_id: "any",
    });
    const insights = deriveKnowledgeInsights(
      [orphan, tagged],
      NO_COLLECTIONS,
      KNOWLEDGE_FIXTURE_NOW,
    );
    const orphanInsight = insights.find((i) => i.category === "orphan");
    expect(orphanInsight).toBeDefined();
    expect(orphanInsight?.severity).toBe("advisory");
    expect(orphanInsight?.ctaHref).toContain("/knowledge/");
  });

  it("surfaces a weak_tag insight when a homed note has 0 or 1 tag", () => {
    const note = makeNote({
      id: "weakly-tagged",
      tags: ["onlyone"],
      collection_id: "any",
    });
    const insights = deriveKnowledgeInsights(
      [note],
      NO_COLLECTIONS,
      KNOWLEDGE_FIXTURE_NOW,
    );
    expect(insights.some((i) => i.category === "weak_tag")).toBe(true);
  });

  it("does not flag a weak_tag hint for orphans (orphan insight wins)", () => {
    const orphan = makeNote({ id: "orphan", tags: [] });
    const insights = deriveKnowledgeInsights(
      [orphan],
      NO_COLLECTIONS,
      KNOWLEDGE_FIXTURE_NOW,
    );
    expect(insights.some((i) => i.category === "weak_tag")).toBe(false);
  });

  it("surfaces a stale insight for notes not touched in 60+ days", () => {
    const stale = makeNote({
      id: "stale",
      tags: ["x"],
      collection_id: "any",
      updated_at: new Date(
        KNOWLEDGE_FIXTURE_NOW.getTime() - 100 * 24 * 60 * 60 * 1000,
      ).toISOString(),
      last_viewed_at: new Date(
        KNOWLEDGE_FIXTURE_NOW.getTime() - 100 * 24 * 60 * 60 * 1000,
      ).toISOString(),
    });
    const insights = deriveKnowledgeInsights(
      [stale],
      NO_COLLECTIONS,
      KNOWLEDGE_FIXTURE_NOW,
    );
    expect(insights.some((i) => i.category === "stale")).toBe(true);
  });

  it("surfaces a tag_dense insight when a single tag appears 5+ times", () => {
    const notes = Array.from({ length: 5 }, (_, i) =>
      makeNote({
        id: `n-${i}`,
        tags: ["shared"],
        collection_id: "any",
      }),
    );
    const insights = deriveKnowledgeInsights(
      notes,
      NO_COLLECTIONS,
      KNOWLEDGE_FIXTURE_NOW,
    );
    expect(insights.some((i) => i.category === "tag_dense")).toBe(true);
  });

  it("surfaces a growth insight when 3+ notes were created this week", () => {
    const fresh = [
      makeNote({
        id: "a",
        tags: ["x"],
        collection_id: "c",
        created_at: new Date(
          KNOWLEDGE_FIXTURE_NOW.getTime() - 1 * 24 * 60 * 60 * 1000,
        ).toISOString(),
      }),
      makeNote({
        id: "b",
        tags: ["x"],
        collection_id: "c",
        created_at: new Date(
          KNOWLEDGE_FIXTURE_NOW.getTime() - 2 * 24 * 60 * 60 * 1000,
        ).toISOString(),
      }),
      makeNote({
        id: "c",
        tags: ["x"],
        collection_id: "c",
        created_at: new Date(
          KNOWLEDGE_FIXTURE_NOW.getTime() - 3 * 24 * 60 * 60 * 1000,
        ).toISOString(),
      }),
    ];
    const insights = deriveKnowledgeInsights(
      fresh,
      NO_COLLECTIONS,
      KNOWLEDGE_FIXTURE_NOW,
    );
    expect(insights.some((i) => i.category === "growth")).toBe(true);
  });

  it("surfaces a scope insight when the corpus crosses 30 notes", () => {
    const notes = Array.from({ length: 31 }, (_, i) =>
      makeNote({
        id: `big-${i}`,
        tags: ["x"],
        collection_id: "c",
      }),
    );
    const insights = deriveKnowledgeInsights(
      notes,
      NO_COLLECTIONS,
      KNOWLEDGE_FIXTURE_NOW,
    );
    expect(insights.some((i) => i.category === "scope")).toBe(true);
  });

  it("orders insights: advisory → info, preserving source order within band", () => {
    const notes = Array.from({ length: 5 }, (_, i) =>
      makeNote({
        id: `n-${i}`,
        tags: ["shared"],
        collection_id: "c",
      }),
    );
    const insights = deriveKnowledgeInsights(
      notes,
      NO_COLLECTIONS,
      KNOWLEDGE_FIXTURE_NOW,
    );
    for (let i = 1; i < insights.length; i += 1) {
      const prev = insights[i - 1]!;
      const curr = insights[i]!;
      const prevRank = prev.severity === "advisory" ? 0 : 1;
      const currRank = curr.severity === "advisory" ? 0 : 1;
      expect(currRank).toBeGreaterThanOrEqual(prevRank);
    }
  });

  it("runs on the SAMPLE_NOTES fixture without throwing", () => {
    expect(() =>
      deriveKnowledgeInsights(SAMPLE_NOTES, SAMPLE_COLLECTIONS, KNOWLEDGE_FIXTURE_NOW),
    ).not.toThrow();
  });
});
