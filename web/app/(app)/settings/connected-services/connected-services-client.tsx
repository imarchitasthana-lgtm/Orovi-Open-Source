import { FeatureUnavailable } from "@/components/ui/feature-unavailable";

export function ConnectedServicesClient() {
  return (
    <FeatureUnavailable
      title="Connected Services"
      description="External services are not connected in this release. Orovi does not report a connection or a sync until account-owned provider connections are implemented."
    />
  );
}
