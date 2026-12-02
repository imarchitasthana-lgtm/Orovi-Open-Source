import { FeatureUnavailable } from "@/components/ui/feature-unavailable";

export function MarketplaceClient() {
  return (
    <FeatureUnavailable
      title="Widget marketplace"
      description="External widget installation is not available in this release. Use dashboard settings to arrange the built-in widgets."
    />
  );
}
