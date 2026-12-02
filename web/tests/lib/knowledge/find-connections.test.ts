import { describe, expect, it } from "vitest";

import {
  findConnections,
  type Note,
  type NoteConnection,
} from "@/lib/knowledge";

const ID = "00000000-0000-4000-8000-000000000001";

function note(input: {
  id: string;
  tags: string[];
  collection_id?: string | null;
  created_at?: string;
  related_note_ids?: string[];
  body?: string;
}): Note {
  return {
    id: input.id,
    owner_id: ID,
    household_id: ID,
    title: `Note ${input.id}`,
    body: input.body ?? `Body for ${input.id}`,
    format: "text",
    tags: input.tags,
    collection_id: input.collection_id ?? null,
    created_at: input.created_at ?? "2026-06-01T12:00:00Z",
    updated_at: "2026-08-01T12:00:00Z",
    last_viewed_at: null,
    related_note_ids: input.related_note_ids ?? [],
    related_goal_ids: [],
    related_task_ids: [],
    related_journal_ids: [],
  };
}

function conn(id: string, a: string, b: string, strength = 0.8): NoteConnection {
  return {
    id,
    source_note_id: a,
    target_note_id: b,
    kind: "related",
    strength,
    why_it_matters: `Because ${a} relates to ${b}`,
  };
}

describe("findConnections", () => {
  const NOW = new Date("2026-08-01T12:00:00Z");

  it("returns no clusters when input is empty", () => {
    expect(findConnections([], NOW)).toEqual([]);
  });

  it("returns no implicit clusters when no notes share 2+ tags", () => {
    const notes = [
      note({ id: "a", tags: ["x"] }),
      note({ id: "b", tags: ["y"] }),
      note({ id: "c", tags: ["z"] }),
    ];
    expect(findConnections(notes, NOW)).toEqual([]);
  });

  it("clusters notes that share 2+ tags into one implicit cluster", () => {
    const notes = [
      note({ id: "a", tags: ["x", "y"] }),
      note({ id: "b", tags: ["x", "y", "z"] }),
      note({ id: "c", tags: ["x", "y"] }),
    ];
    const clusters = findConnections(notes, NOW);
    expect(clusters).toHaveLength(1);
    expect(clusters[0]?.note_ids.sort()).toEqual(["a", "b", "c"]);
  });

  it("picks an anchor that is oldest + most-related", () => {
    const notes = [
      note({
        id: "newcomer",
        tags: ["x", "y"],
        created_at: "2026-07-15T12:00:00Z",
      }),
      note({
        id: "old-rich",
        tags: ["x", "y"],
        created_at: "2025-01-01T12:00:00Z",
        related_note_ids: ["newcomer", "other"],
      }),
      note({
        id: "other",
        tags: ["x", "y"],
        related_note_ids: ["old-rich"],
      }),
    ];
    const clusters = findConnections(notes, NOW);
    expect(clusters[0]?.anchor_note_id).toBe("old-rich");
  });

  it("builds an explicit cluster from NoteConnection edges", () => {
    const notes = [
      note({ id: "a", tags: [] }),
      note({ id: "b", tags: [] }),
      note({ id: "c", tags: [] }),
    ];
    const connections = [
      conn("c1", "a", "b"),
      conn("c2", "b", "c"),
    ];
    const clusters = findConnections(notes, NOW, connections);
    expect(clusters.length).toBeGreaterThan(0);
    const explicit = clusters.find((c) => c.note_ids.length === 3);
    expect(explicit).toBeDefined();
    expect(explicit?.note_ids.sort()).toEqual(["a", "b", "c"]);
  });

  it("deduplicates by note-set, keeping the strongest strength", () => {
    const notes = [
      note({ id: "a", tags: ["x", "y"] }),
      note({ id: "b", tags: ["x", "y"] }),
    ];
    // The same {a,b} pair is reachable via BOTH implicit (tags)
    // and explicit edges. After dedup there should be one cluster.
    const connections = [conn("c1", "a", "b", 0.92)];
    const clusters = findConnections(
      notes,
      new Date("2026-08-01T12:00:00Z"),
      connections,
    );
    expect(clusters.length).toBe(1);
    expect(clusters[0]!.strength).toBeGreaterThan(0.4);
  });

  it("orders clusters by strength descending", () => {
    const notes = [
      note({ id: "a", tags: ["m", "n"] }),
      note({ id: "b", tags: ["m", "n"] }),
      note({
        id: "c",
        tags: ["p", "q", "r"],
        related_note_ids: ["d"],
      }),
      note({ id: "d", tags: ["p", "q", "r"] }),
    ];
    const connections = [
      conn("weak", "a", "b", 0.3),
      conn("strong", "c", "d", 0.95),
    ];
    const clusters = findConnections(notes, NOW, connections);
    expect(clusters.length).toBeGreaterThanOrEqual(2);
    expect(clusters[0]!.strength).toBeGreaterThanOrEqual(clusters[1]!.strength);
  });
});
