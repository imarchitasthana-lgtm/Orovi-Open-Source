import { describe, expect, it } from "vitest";

import { deriveKnowledgeEmptyState, type Collection, type Note } from "@/lib/knowledge";

const ID = "00000000-0000-4000-8000-000000000001";

function note(id: string): Note {
  return {
    id,
    owner_id: ID,
    household_id: ID,
    title: id,
    body: "",
    format: "text",
    tags: [],
    collection_id: null,
    created_at: "2026-08-01T12:00:00Z",
    updated_at: "2026-08-01T12:00:00Z",
    last_viewed_at: null,
    related_note_ids: [],
    related_goal_ids: [],
    related_task_ids: [],
    related_journal_ids: [],
  };
}

function collection(id: string): Collection {
  return {
    id,
    title: id,
    description: null,
    kind: "ideas",
    custom_kind_label: null,
    color: "primary",
    created_at: "2026-08-01T12:00:00Z",
    updated_at: "2026-08-01T12:00:00Z",
    note_count: 0,
    is_system: false,
  };
}

describe("deriveKnowledgeEmptyState", () => {
  it("returns the blank variant when no notes and no collections", () => {
    const result = deriveKnowledgeEmptyState({
      noteCount: 0,
      collectionCount: 0,
      recent: [],
      collections: [],
    });
    expect(result.kind).toBe("blank");
    expect(result.headline).toBe("Your second brain starts here.");
    expect(result.cta_href).toBe("/knowledge/capture");
  });

  it("returns needs_homing when notes exist but collections are empty", () => {
    const result = deriveKnowledgeEmptyState({
      noteCount: 3,
      collectionCount: 0,
      recent: [note("a")],
      collections: [],
    });
    expect(result.kind).toBe("needs_homing");
    expect(result.headline).toBe("Give your notes a home.");
    expect(result.body).toContain("3 notes");
    expect(result.cta_href).toBe("/knowledge/collections/new");
  });

  it("returns early when noteCount is at or under the early boundary", () => {
    const result = deriveKnowledgeEmptyState({
      noteCount: 3,
      collectionCount: 1,
      recent: [note("a")],
      collections: [collection("c")],
    });
    expect(result.kind).toBe("early");
    expect(result.cta_href).toBe("/knowledge/capture");
  });

  it("returns rhythm when notes and collections present and recent note has a title", () => {
    const recentNote: Note = { ...note("warm"), title: "Warm idea" };
    const result = deriveKnowledgeEmptyState({
      noteCount: 12,
      collectionCount: 3,
      recent: [recentNote],
      collections: [collection("c1"), collection("c2")],
    });
    expect(result.kind).toBe("rhythm");
    expect(result.body).toContain("Warm idea");
  });

  it("returns rhythm fallthrough with no recent even when corpus exceeds the early boundary", () => {
    const result = deriveKnowledgeEmptyState({
      noteCount: 12,
      collectionCount: 3,
      recent: [],
      collections: [collection("c1"), collection("c2")],
    });
    expect(result.kind).toBe("rhythm");
    expect(result.cta_href).toBe("/knowledge/capture");
  });

  it("returns the empty-collection branch when collections exist but notes don't", () => {
    const result = deriveKnowledgeEmptyState({
      noteCount: 0,
      collectionCount: 2,
      recent: [],
      collections: [collection("c1"), collection("c2")],
    });
    expect(result.kind).toBe("early");
    expect(result.eyebrow).toBe("Empty collection(s)");
    expect(result.headline).toBe("Your collections are waiting.");
    expect(result.body).toContain("2 collections");
    expect(result.cta_href).toBe("/knowledge/capture");
  });
});
