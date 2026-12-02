import { FeatureUnavailable } from "@/components/ui/feature-unavailable";

export function ReadingSettingsClient() {
  return (
    <FeatureUnavailable
      title="Reading"
      description="The reader and reading synchronization are not available in this release. There are no reading settings to change yet."
    />
  );
}
