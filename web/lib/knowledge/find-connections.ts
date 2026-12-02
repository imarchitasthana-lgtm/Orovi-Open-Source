import type {
  KnowledgeCluster,
  Note,
  NoteConnection,
  NoteConnectionKind,
} from "./types";

/**
 * Orovi — connection finder.
 *
 * Combines two clustering signals into a single `KnowledgeCluster[]`:
 *
 *   1. Implicit co-tag clusters (notes that share ≥2 tags).
 *   2. Explicit `NoteConnection[]` edges supplied by the user or
 *      by a future server-side relationship-extraction pipeline.
 *
 * Pure, deterministic. The anchor for each cluster is the oldest
 * note in the cluster whose `related_*_ids` list is the longest —
 * a stable, repeatable choice. The title is the most-frequent
 * shared tag in the cluster (or "Notes" if nothing dominates).
 */

const CO_TAG_THRESHOLD = 2;
const MIN_CLUSTER_SIZE = 2;
const MAX_CLUSTER_TITLE_TAGS = 3;

function mapById<T extends { id: string }>(items: T[]): Map<string, T> {
  const map = new Map<string, T>();
  for (const item of items) map.set(item.id, item);
  return map;
}

function pickClusterTitle(tagCounts: Map<string, number>): string {
  // Pick the top up-to-three tags by frequency, joined by " + ".
  const sorted = Array.from(tagCounts.entries())
    .filter(([, count]) => count >= 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_CLUSTER_TITLE_TAGS)
    .map(([tag]) => tag);
  if (sorted.length === 0) return "Notes";
  return sorted.join(" + ");
}

function findAnchor(
  notes: Note[],
  ids: Set<string>,
  noteById: Map<string, Note>,
  now: Date,
): Note {
  let anchor: Note | null = null;
  let anchorScore = Number.NEGATIVE_INFINITY;
  for (const id of ids) {
    const note = noteById.get(id);
    if (!note) continue;
    // Oldest note wins (`ageDays` is largest when `created_at` is in
    // the past). Tiebreak with a *tiny* relation-count bonus so a
    // heavily-linked ancestor outranks a bare older note, but age
    // still dominates — the sign in the original formula was flipped
    // and we’re fixing it here.
    const ageDays =
      (now.getTime() - new Date(note.created_at).getTime()) /
      (1000 * 60 * 60 * 24);
    const score =
      ageDays +
      0.01 *
        (note.related_note_ids.length +
          note.related_goal_ids.length +
          note.related_task_ids.length);
    if (anchor === null || score > anchorScore) {
      anchor = note;
      anchorScore = score;
    }
  }
  // `anchor` cannot be null because ids came from `notes`.
  return (anchor ?? notes[0]!);
}

function clusterWhy(
  notes: Note[],
  ids: Set<string>,
  tagCounts: Map<string, number>,
): string {
  const sharedTags = Array.from(tagCounts.entries())
    .filter(([, count]) => count >= 2)
    .map(([tag]) => tag);
  if (sharedTags.length === 0 && notes.length === ids.size) {
    return `${ids.size} notes linked by your explicit connections.`;
  }
  if (sharedTags.length === 0) {
    return `${ids.size} notes — Orovi thinks they belong together.`;
  }
  return `${ids.size} notes share the thread: ${sharedTags.slice(0, 3).join(", ")}.`;
}

function pairStrength(a: Note, b: Note): number {
  const aTags = new Set(a.tags.map((t) => t.toLowerCase()));
  const bTags = new Set(b.tags.map((t) => t.toLowerCase()));
  let intersection = 0;
  for (const tag of aTags) if (bTags.has(tag)) intersection += 1;
  const union = new Set([...aTags, ...bTags]).size;
  if (union === 0) return 0;
  // Jaccard-ish, biased toward overlap rather than union.
  return Math.min(1, intersection / Math.min(MIN_CLUSTER_SIZE + 1, union));
}

function buildImplicitClusters(notes: Note[], now: Date): KnowledgeCluster[] {
  const clusters: KnowledgeCluster[] = [];
  const visited = new Set<string>();

  // Pre-sort by id so the cluster id is stable across input orders.
  const sortedNotes = notes
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id));

  for (const startNote of sortedNotes) {
    if (visited.has(startNote.id)) continue;
    if (startNote.tags.length === 0) continue;

    const group = new Set<string>([startNote.id]);
    const tagCounts = new Map<string, number>();
    for (const tag of startNote.tags) {
      tagCounts.set(tag.toLowerCase(), (tagCounts.get(tag.toLowerCase()) ?? 0) + 1);
    }
    for (const candidate of sortedNotes) {
      if (candidate.id === startNote.id) continue;
      if (visited.has(candidate.id)) continue;
      const overlap = candidate.tags.filter((tag) =>
        startNote.tags.includes(tag),
      ).length;
      const shared = overlap >= CO_TAG_THRESHOLD;
      if (!shared) continue;
      group.add(candidate.id);
      for (const tag of candidate.tags.filter((t) =>
        startNote.tags.includes(t),
      )) {
        const key = tag.toLowerCase();
        tagCounts.set(key, (tagCounts.get(key) ?? 0) + 1);
      }
    }
    if (group.size < MIN_CLUSTER_SIZE) continue;
    for (const id of group) visited.add(id);
    clusters.push({
      id: `cluster-shared-${Array.from(group).sort().join("-")}`,
      anchor_note_id:
        findAnchor(sortedNotes, group, mapById(sortedNotes), now).id,
      note_ids: Array.from(group).sort(),
      title: pickClusterTitle(tagCounts),
      why_these_cluster: clusterWhy(sortedNotes, group, tagCounts),
      strength: 0.6,
    });
  }
  return clusters;
}

function buildExplicitClusters(
  notes: Note[],
  connections: NoteConnection[],
  now: Date,
): KnowledgeCluster[] {
  if (connections.length === 0) return [];
  const noteById = mapById(notes);
  const adjacency = new Map<string, Set<string>>();
  for (const conn of connections) {
    if (!adjacency.has(conn.source_note_id)) {
      adjacency.set(conn.source_note_id, new Set());
    }
    if (!adjacency.has(conn.target_note_id)) {
      adjacency.set(conn.target_note_id, new Set());
    }
    adjacency.get(conn.source_note_id)!.add(conn.target_note_id);
    adjacency.get(conn.target_note_id)!.add(conn.source_note_id);
  }
  const visited = new Set<string>();
  const clusters: KnowledgeCluster[] = [];

  for (const start of adjacency.keys()) {
    if (visited.has(start)) continue;
    const group = new Set<string>([start]);
    const queue: string[] = [start];
    while (queue.length > 0) {
      const next = queue.shift()!;
      const neighbours = adjacency.get(next) ?? new Set<string>();
      for (const neighbour of neighbours) {
        if (group.has(neighbour)) continue;
        group.add(neighbour);
        queue.push(neighbour);
      }
    }
    if (group.size < MIN_CLUSTER_SIZE) continue;
    for (const id of group) visited.add(id);

    const groupNotes = Array.from(group)
      .map((id) => noteById.get(id))
      .filter((n): n is Note => Boolean(n));

    const tagCounts = new Map<string, number>();
    for (const note of groupNotes) {
      for (const tag of note.tags) {
        const key = tag.toLowerCase();
        tagCounts.set(key, (tagCounts.get(key) ?? 0) + 1);
      }
    }

    let totalStrength = 0;
    let pairs = 0;
    for (const conn of connections) {
      if (group.has(conn.source_note_id) && group.has(conn.target_note_id)) {
        totalStrength += conn.strength;
        pairs += 1;
      }
    }
    const strength = pairs > 0 ? totalStrength / pairs : 0.5;

    clusters.push({
      id: `cluster-explicit-${Array.from(group).sort().join("-")}`,
      anchor_note_id: findAnchor(notes, group, noteById, now).id,
      note_ids: Array.from(group).sort(),
      title: pickClusterTitle(tagCounts),
      why_these_cluster: clusterWhy(
        groupNotes,
        group,
        tagCounts,
      ),
      strength: Math.min(1, Math.max(0.4, strength)),
    });
  }
  return clusters;
}

export function supplementWithPairStrength(
  notes: Note[],
  cluster: KnowledgeCluster,
): KnowledgeCluster {
  if (cluster.note_ids.length < 2) return cluster;
  const noteById = mapById(notes);
  let sum = 0;
  let pairs = 0;
  for (let i = 0; i < cluster.note_ids.length; i += 1) {
    for (let j = i + 1; j < cluster.note_ids.length; j += 1) {
      const a = noteById.get(cluster.note_ids[i]!);
      const b = noteById.get(cluster.note_ids[j]!);
      if (!a || !b) continue;
      sum += pairStrength(a, b);
      pairs += 1;
    }
  }
  if (pairs === 0) return cluster;
  const overlap = sum / pairs;
  return { ...cluster, strength: Math.min(1, (cluster.strength + overlap) / 2) };
}

export function findConnections(
  notes: Note[],
  now: Date,
  connections: NoteConnection[] = [],
): KnowledgeCluster[] {
  const implicit = buildImplicitClusters(notes, now);
  const explicit = buildExplicitClusters(notes, connections, now);
  const all = [...implicit, ...explicit];
  // Deduplicate by note-set; keep the strongest pair.
  const merged = new Map<string, KnowledgeCluster>();
  for (const cluster of all) {
    const key = cluster.note_ids.slice().sort().join("|");
    const existing = merged.get(key);
    if (!existing) {
      merged.set(key, cluster);
      continue;
    }
    if (cluster.strength > existing.strength) merged.set(key, cluster);
  }
  const deduped = Array.from(merged.values());
  const supplemented = deduped.map((cluster) =>
    supplementWithPairStrength(notes, cluster),
  );
  // Deterministic order: strongest first.
  return supplemented.sort((a, b) =>
    a.strength === b.strength ? a.id.localeCompare(b.id) : b.strength - a.strength,
  );
}

export const __testables = {
  findConnections,
  buildImplicitClusters,
  buildExplicitClusters,
  pairStrength,
  supplementWithPairStrength,
};

export type { NoteConnectionKind };
