/**
 * Orovi — Trust Center export-plan deriver.
 *
 * Pure. Given a strategy and the `dataFormatsByCategory` table,
 * returns a deterministic `ExportPlan` with enabled flags + size
 * estimate. The `contains_description` string is composed in
 * plain language; we never reveal bytes or file paths.
 *
 * Strategies:
 *   - all       ─ every category, every supported format
 *   - curated   ─ tasks+goals+journal+knowledge+memories+ai_interactions
 *   - minimal   ─ memories + settings only
 */

import { bytesToSizeLabel, safeCuratedChoices } from "./constants";
import { DATA_CATEGORIES } from "./types";

import type {
  DataCategory,
  ExportChoice,
  ExportConcern,
  ExportFormat,
  ExportHomeView,
  ExportPlan,
  ExportStrategyKind,
  TrustCenterInputs,
} from "./types";

const STRATEGY_TO_CATEGORIES: Record<
  ExportStrategyKind,
  { enabled: DataCategory[] }
> = {
  all: {
    enabled: [...DATA_CATEGORIES],
  },
  curated: {
    enabled: [
      "tasks",
      "goals",
      "journal",
      "knowledge",
      "memories",
      "ai_interactions",
    ],
  },
  minimal: {
    enabled: ["memories", "ai_interactions"],
  },
};

const EXPORT_FORMATS_BY_CATEGORY: Record<DataCategory, ExportFormat[]> = {
  tasks: ["json", "csv"],
  goals: ["json", "markdown"],
  journal: ["markdown", "json"],
  knowledge: ["markdown", "json"],
  memories: ["json"],
  projects: ["json", "markdown"],
  files: ["json"],
  ai_interactions: ["json", "markdown"],
};

export function deriveExportPlan(
  inputs: TrustCenterInputs,
  strategy: ExportStrategyKind = "curated",
): ExportPlan {
  const seed = safeCuratedChoices();
  const enabledSet = new Set(STRATEGY_TO_CATEGORIES[strategy].enabled);

  const choices: ExportChoice[] = seed.map((c) => ({
    ...c,
    enabled: enabledSet.has(c.category),
    formats: EXPORT_FORMATS_BY_CATEGORY[c.category] as ExportFormat[],
  }));

  const enabledCount = choices.filter((c) => c.enabled).length;
  let totalBytes = 0;
  for (const c of choices) {
    if (!c.enabled) continue;
    totalBytes += (inputs.counts[c.category] ?? 0) * 1024;
  }
  const total_size_label = bytesToSizeLabel(totalBytes);
  const total_categories = enabledCount;
  const estimated_at_label = `about ${Math.max(1, Math.round(totalBytes / (50 * 1024)))} minutes`;

  const contains_description = (() => {
    if (strategy === "all") {
      return "Everything Orovi stores, in formats your tools already understand.";
    }
    if (strategy === "minimal") {
      return "Just your memories and the conversations that informed them.";
    }
    return "Tasks, goals, journal, knowledge, memories, and AI conversations — the essentials that travel with you.";
  })();

  return {
    strategy,
    choices,
    total_categories,
    total_size_label,
    estimated_at_label,
    contains_description,
  };
}

export function deriveExportHome(
  inputs: TrustCenterInputs,
  strategy: ExportStrategyKind = "curated",
): ExportHomeView {
  const plan = deriveExportPlan(inputs, strategy);
  return {
    plan,
    concerns: EXPORT_CONCERNS,
  };
}

const EXPORT_CONCERNS: ExportConcern[] = [
  {
    id: "can-i-leave",
    concern: "Can I leave Orovi with my data?",
    reassurance:
      "Yes. The export is a complete copy of everything Orovi remembers about you. Import it into another tool or keep it as your own.",
  },
  {
    id: "third-parties",
    concern: "Will this export go through any third party?",
    reassurance:
      "No. The archive is generated locally on this device; you choose where to save it.",
  },
  {
    id: "re-import",
    concern: "Can I re-import the same file later?",
    reassurance:
      "Yes — Orovi recognises its own archives. Drop the JSON back into the workspace and the records return.",
  },
];

export const __testables = {
  deriveExportPlan,
  deriveExportHome,
  STRATEGY_TO_CATEGORIES,
  EXPORT_CONCERNS,
};
