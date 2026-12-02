import { ExportDataSection } from "../../settings/trust/components/export-data-section";

/**
 * Export route — server, renders the ExportCard with the default
 * `curated` strategy. The strategy can be flipped on the client
 * via the picker inside the card.
 */
export default function PrivacyExportPage() {
  return (
    <div className="grid gap-6">
      <p className="max-w-prose text-sm text-muted-foreground">
        Take your saved information with you. JSON exports include your records; attached file
        contents are not bundled into the download.
      </p>
      <ExportDataSection />
    </div>
  );
}
