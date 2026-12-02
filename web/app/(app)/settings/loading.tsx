import { PageLoading } from "@/components/ui/loading-states";

/**
 * Settings workspace loading state.
 */
export default function SettingsLoading() {
  return <PageLoading label="Loading settings…" description="Preparing your preferences." />;
}
