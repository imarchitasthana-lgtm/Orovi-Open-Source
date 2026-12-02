/**
 * Orovi — `web/hooks` public barrel.
 *
 * Single import path for every React hook so callers can write
 *   import { useDeviceProfile, useContainerQuery } from "@/hooks";
 * without chasing per-hook paths.
 *
 * The barrel is intentionally permissive — tests may import
 * directly from a path, but production consumers go through here.
 */

export { default as useContainerQuery } from "./use-container-query";
export type { ContainerBreakpoint } from "./use-container-query";

export { default as useDeviceProfile } from "./use-device-profile";

export { useInstallPrompt } from "./use-install-prompt";

export { useMounted } from "./use-mounted";

export { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect";

export { useLocalStorage } from "./use-local-storage";

export { useMediaQuery } from "./use-media-query";

export { useOnline } from "./use-online";

export { default as useOrientation } from "./use-orientation";

export { useVoiceCapture } from "./use-voice-capture";

export { useOutbox } from "./use-outbox";

export { default as usePreferredInputMode } from "./use-preferred-input-mode";

export { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

export { default as useSafeAreaInsets } from "./use-safe-area-insets";
export type { SafeAreaInsets } from "./use-safe-area-insets";

export { default as useTouchCapability } from "./use-touch-capability";

export { useDebounce } from "./use-debounce";

export { useTasks, useHealth } from "./use-dashboard";

export { useJournalToday, useJournalEntry, useJournalSearch } from "./use-journal";

export { usePinnedResults, useSearchHistory, useRecentCommands } from "./use-search-collections";

export { useStatisticsOverview, useStatisticsTrends, useStatisticsInsights } from "./use-statistics";

export { useBooks, useBook, useBookContent } from "./use-reading";

export { useConversations, useConversation, useRenameConversation } from "./use-ai-chat";

export { useAiHome } from "./use-ai-home";

export { useServiceWorker } from "./use-service-worker";

export { useHotkeys } from "./use-hotkeys";

export { useFocusTrap } from "./use-focus-trap";

export { useEventListener } from "./use-event-listener";

export { useSearch } from "./use-search";

export { useGoals } from "./use-goals";

export { useMarkdownShortcuts } from "./use-markdown-shortcuts";
