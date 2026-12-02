import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  LayoutDashboard,
  ListTodo,
  MessageSquare,
  Search,
} from "lucide-react";
import { BrandMark } from "@/components/ui/brand-mark";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const destinations = [
  { label: "Today", icon: LayoutDashboard },
  { label: "Growth Graph", icon: ListTodo },
  { label: "Areas", icon: CalendarDays },
  { label: "Progress", icon: BookOpen },
  { label: "Orovi AI", icon: MessageSquare },
];

/** Empty workspace preview using the app's card primitives. No auth, reads or mutations. */
export function WorkspaceExample({
  showNavigation = true,
  compact = false,
}: {
  showNavigation?: boolean;
  compact?: boolean;
}) {
  return (
    <div
      className="orovi-workspace-example overflow-hidden rounded-2xl border border-border bg-background text-foreground"
      aria-label="Example Orovi workspace before you add your own data"
    >
      <div className="flex items-center justify-between border-b border-border px-5 py-3 text-xs">
        <span className="flex items-center gap-2">
          <BrandMark size={22} /> Orovi
        </span>
        <span className="flex items-center gap-2 text-muted-foreground">
          <Search size={13} aria-hidden="true" /> Workspace preview
        </span>
      </div>
      <div className="flex min-w-0">
        {showNavigation ? (
          <aside
            className="bg-card/60 hidden w-32 shrink-0 border-r border-border px-3 py-5 sm:block"
            aria-label="Example navigation"
          >
            {destinations.map(({ label, icon: Icon }) => (
              <div
                key={label}
                className={`mb-1 flex items-center gap-2 rounded-lg px-2 py-2.5 text-xs ${label === "Today" ? "bg-muted text-primary" : "text-muted-foreground"}`}
              >
                <Icon size={14} aria-hidden="true" />
                {label}
              </div>
            ))}
            <p className="mt-12 px-2 text-[10px] text-muted-foreground">A little more clarity.</p>
          </aside>
        ) : null}
        <div className="min-w-0 flex-1 space-y-4 p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">Your daily workspace</p>
            <span className="rounded-full border border-border px-2 py-1 text-[10px] text-muted-foreground">
              Starts empty
            </span>
          </div>
          <div>
            <h3 className="text-2xl font-semibold tracking-tight">Make today your own.</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Make space for one thing that matters.
            </p>
          </div>
          <Card className="border-border bg-card">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Today&apos;s focus
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              <p className="text-base font-medium">Connect your first goal</p>
              <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                <span>Goal → weekly outcome → next action</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </div>
            </CardContent>
          </Card>
          <div className="grid gap-4 xl:grid-cols-2">
            <Card className="border-border bg-card">
              <CardHeader className="p-4 pb-1">
                <CardTitle className="text-sm">Up next</CardTitle>
              </CardHeader>
              <CardContent className="gap-0 p-4 pt-1">
                <p className="py-3 text-xs leading-6 text-muted-foreground">
                  No weekly outcomes yet. Choose what a successful week looks like.
                </p>
              </CardContent>
            </Card>
            {compact ? null : (
              <Card className="border-border bg-card">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-sm">A moment to reflect</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-1">
                  <p className="text-xs leading-6 text-muted-foreground">
                    Your journal starts empty. Write a reflection when you are ready.
                  </p>
                  <div className="mt-4 flex items-center gap-2 text-[10px] text-muted-foreground">
                    <BookOpen size={12} aria-hidden="true" /> Your own words, saved in your journal
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
          <div className="flex items-center gap-2 border-t border-border pt-3 text-[10px] text-muted-foreground">
            <CalendarDays size={13} aria-hidden="true" />
            Goals, actions, and evidence of growth, connected.
          </div>
        </div>
      </div>
    </div>
  );
}
