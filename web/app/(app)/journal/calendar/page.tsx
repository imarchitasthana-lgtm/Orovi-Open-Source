import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

import { JournalCalendar } from "../components/journal-calendar";

/**
 * `/journal/calendar` — Full-page calendar view.
 *
 * Provides a larger, more navigable calendar than the sidebar
 * thumbnail. Days with entries link directly to the entry; the
 * "Today" button jumps to the current month and links to today.
 */
export default function JournalCalendarPage() {
  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Calendar"
        description="Browse and jump to any journal entry by date."
        action={
          <Button asChild variant="outline">
            <Link href="/journal/today">Today</Link>
          </Button>
        }
      />
      <div className="flex flex-1 flex-col rounded-lg border border-border bg-card p-4">
        <JournalCalendar variant="large" showToday className="flex-1" />
      </div>
    </div>
  );
}
