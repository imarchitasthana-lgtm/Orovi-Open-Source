import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
export default function IntegrationsSettingsPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="External integrations"
        description="Manage your Google and Microsoft calendar connections."
      />
      <Button asChild>
        <Link href="/calendar/connections">Manage calendars</Link>
      </Button>
      <p className="text-sm text-muted-foreground">
        Other productivity and wearable integrations are not available yet.
      </p>
    </div>
  );
}
