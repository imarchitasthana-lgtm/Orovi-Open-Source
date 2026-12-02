import { PageHeader } from "@/components/ui/page-header";

import { JournalSearch } from "../components/journal-search";

interface JournalSearchPageProps {
  searchParams: {
    q?: string;
  };
}

/**
 * `/journal/search` — Full-text journal search.
 *
 * Accepts an initial query via `?q=`. The search input itself is a
 * client component, but the page shell remains a server component
 * so Next.js can render the initial markup without sending JS to
 * the client.
 */
export default function JournalSearchPage({ searchParams }: JournalSearchPageProps) {
  const initialQuery = typeof searchParams.q === "string" ? searchParams.q : "";

  return (
    <div className="flex h-full flex-col">
      <PageHeader title="Search journal" description="Find past entries by keyword or phrase." />
      <JournalSearch initialQuery={initialQuery} />
    </div>
  );
}
