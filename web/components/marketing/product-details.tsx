import { BookOpen, CalendarDays, ListTodo, MessageSquare } from "lucide-react";
import { WorkspaceExample } from "./workspace-example";

const features = [
  {
    icon: ListTodo,
    title: "Goals connected to action",
    description:
      "Choose a goal in any life area, give this week an outcome, and connect the tasks that move it forward.",
  },
  {
    icon: CalendarDays,
    title: "A week with direction",
    description:
      "Choose weekly outcomes and realistic daily capacity. Today shows connected next steps and explains why they matter.",
  },
  {
    icon: BookOpen,
    title: "Progress you can point to",
    description:
      "Save milestones and evidence, write reflections, and review what worked before deciding what comes next.",
  },
  {
    icon: MessageSquare,
    title: "AI help, when you ask",
    description:
      "Ask questions and review suggestions. Choose which saved context the assistant can use; you stay in charge of the next step.",
  },
];

export function ProductDetails({ showPreview = true }: { showPreview?: boolean }) {
  return (
    <div className="space-y-12">
      {showPreview && (
        <section aria-labelledby="preview-title">
          <p className="mb-3 text-xs uppercase tracking-[.16em] text-primary">See the workspace</p>
          <h2 id="preview-title" className="landing-headline mb-4 text-3xl tracking-tight">
            One home for the day ahead.
          </h2>
          <p className="mb-6 max-w-2xl text-sm leading-7 text-muted-foreground">
          Today connects your goals, weekly outcomes, and daily actions. Tasks, calendar, journal,
          and optional AI support that routine. Your account starts empty, ready for your own plans.
          </p>
          <WorkspaceExample />
        </section>
      )}
      <section aria-labelledby="capabilities-title">
        <h2 id="capabilities-title" className="landing-headline text-3xl tracking-tight">
          What you can do with Orovi.
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {features.map(({ icon: Icon, title, description }) => (
            <article key={title} className="rounded-2xl border border-border bg-card p-5">
              <Icon className="mb-4 text-primary" size={22} aria-hidden="true" />
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{description}</p>
            </article>
          ))}
        </div>
      </section>
      <section
        aria-labelledby="difference-title"
        className="rounded-2xl border border-border bg-card p-6 sm:p-8"
      >
        <p className="mb-3 text-xs uppercase tracking-[.16em] text-primary">Why choose Orovi?</p>
        <h2 id="difference-title" className="landing-headline text-3xl tracking-tight">
          Less switching. More context.
        </h2>
        <p className="mt-4 text-sm leading-7 text-muted-foreground">
          If your goals live apart from your task list, it is easy to stay busy without seeing
          progress. Orovi connects direction, weekly outcomes, daily actions, and saved evidence,
          with room for your calendar, reflections, and optional AI help.
        </p>
        <ul className="mt-5 space-y-3 text-sm leading-6">
          <li>
            <strong>For your everyday life:</strong> organise personal plans and reflections
            alongside tasks.
          </li>
          <li>
            <strong>Your decisions stay yours:</strong> review AI suggestions before acting, and
            control its saved context.
          </li>
          <li>
            <strong>Free during beta:</strong> try the current version without a card. Beta features
            are still being developed.
          </li>
        </ul>
        <p className="mt-5 text-xs leading-6 text-muted-foreground">
          AI uses a configured cloud provider. Messages and permitted context are sent to that
          provider. You choose what context to share.
        </p>
      </section>
    </div>
  );
}
