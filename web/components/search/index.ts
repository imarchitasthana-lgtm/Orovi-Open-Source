/**
 * Orovi — universal command-center components barrel.
 *
 * Single import path for every composite the universal search
 * surface renders. The existing `web/components/ui/command-palette.tsx`
 * owns the cmdk + `useHotkeys` shell + result preview panel; this
 * barrel owns the intelligence-layer cards that decorate it.
 */

export { CommandResultCard } from "./command-result-card";
export { CommandAnswerCard } from "./command-answer-card";
export { CommandIntentPill } from "./command-intent-pill";
export { CommandEmptyState } from "./command-empty-state";
export { CommandRecentQueries } from "./command-recent-queries";
export { CommandPillarCoverage } from "./command-pillar-coverage";
