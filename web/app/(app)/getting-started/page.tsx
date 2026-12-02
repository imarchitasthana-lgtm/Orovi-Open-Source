import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

const steps = [
  {
    title: "Get one thing out of your head",
    body: "Capture a task, a note, or a journal thought. Choose where it belongs and look for the saved confirmation.",
    href: "/capture",
    action: "Capture something",
  },
  {
    title: "See what needs your attention",
    body: "Use Tasks for what you need to do and Calendar for your commitments. Add dates and estimates only when they help.",
    href: "/tasks",
    action: "Open tasks",
  },
  {
    title: "Keep the bigger picture",
    body: "Connect your work to goals when you're ready. Use your journal to reflect and Focus to work on one task at a time.",
    href: "/goals",
    action: "Explore goals",
  },
];

export default function GettingStartedPage() {
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <PageHeader
        title="Make Orovi yours"
        description="Start with what you need today. The rest can wait."
      />
      <ol className="grid gap-4">
        {steps.map((step, i) => (
          <li key={step.href} className="rounded-xl border border-border bg-card p-5">
            <h2 className="text-lg font-medium">
              {i + 1}. {step.title}
            </h2>
            <p className="my-3 text-sm text-muted-foreground">{step.body}</p>
            <Button asChild variant="outline">
              <Link href={step.href}>{step.action}</Link>
            </Button>
          </li>
        ))}
      </ol>
      <section
        className="grid gap-3 rounded-xl border border-border p-5"
        aria-label="Useful shortcuts"
      >
        <h2 className="font-medium">Find things without navigating every section</h2>
        <p className="text-sm text-muted-foreground">
          Search in the top bar looks across tasks, goals, notes, calendar events, journals, books,
          and chat titles. Use Ctrl/⌘ K for search and Ctrl/⌘ Shift C for capture while browsing.
        </p>
        <p className="text-sm text-muted-foreground">
          Core tasks, notes, calendar, and journaling don't require AI. AI chat is available when
          you want assistance.
        </p>
      </section>
      <section className="grid gap-3 rounded-xl border border-border p-5" aria-label="Your data">
        <h2 className="font-medium">Keep control of your information</h2>
        <p className="text-sm text-muted-foreground">
          A draft is different from a saved record. Capture keeps a recovery draft in this browser
          tab, but saving to your account requires a connection. Always check the save confirmation.
        </p>
        <div className="flex flex-wrap gap-4 text-sm underline">
          <Link href="/tasks/import">Import your tasks</Link>
          <Link href="/privacy/export">Export your data</Link>
          <Link href="/privacy">Privacy controls</Link>
          <Link href="/settings/appearance">Appearance</Link>
          <Link href="/support">Get help</Link>
        </div>
      </section>
    </div>
  );
}
