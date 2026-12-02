import Link from "next/link";
import { ArrowUpRight, Check, Sparkles } from "lucide-react";
import { BrandMark } from "@/components/ui/brand-mark";
import { site } from "@/config/site";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main
      id="orovi-main"
      className="orovi-auth relative isolate flex min-h-dvh flex-col overflow-hidden bg-background text-foreground"
    >
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-7 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label={`${site.name} home`}>
          <BrandMark size={30} />
          <span className="text-lg font-semibold tracking-tight">{site.name}</span>
        </Link>
        <Link
          href="/"
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          Explore Orovi <ArrowUpRight size={15} />
        </Link>
      </header>
      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-6 px-6 py-4 sm:gap-10 sm:px-8 sm:py-8 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:py-14">
        <section className="mx-auto w-full max-w-lg space-y-4 sm:space-y-7">
          <p className="border-primary/20 bg-primary/10 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium text-primary">
            <Sparkles size={14} /> A little less noise. A lot more clarity.
          </p>
          <h1 className="text-3xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]">
            Your day.
            <br />
            <span className="text-primary">With room to breathe.</span>
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:hidden">
            Tasks, plans, and reflection. One clear next step.
          </p>
          <p className="hidden max-w-md text-base leading-relaxed text-muted-foreground sm:block">
            Bring your tasks, plans, and reflections together. Turn everything on your mind into a
            next step you can actually take.
          </p>
          <div
            className="border-border/60 hidden border-t pt-6 sm:block"
            aria-label="Example daily plan"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                A calmer kind of today
              </span>
              <span className="bg-primary/10 rounded-full px-2.5 py-1 text-xs text-primary">
                Example
              </span>
            </div>
            <p className="mb-4 mt-3 text-lg font-medium">One meaningful step at a time.</p>
            {[
              "Make space for your most important task",
              "Keep the small things in one place",
              "End the day with a moment to reflect",
            ].map((line) => (
              <div key={line} className="flex items-center gap-3 py-3 text-sm">
                <span className="bg-primary/10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-primary">
                  <Check size={13} />
                </span>
                {line}
              </div>
            ))}
          </div>
          <p className="hidden text-sm text-muted-foreground sm:block">
            Start free. Shape a rhythm that works for you.
          </p>
        </section>
        <div className="orovi-auth-form mx-auto w-full max-w-md text-foreground">{children}</div>
      </div>
      <footer className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-3 px-6 py-7 text-xs text-muted-foreground sm:px-8">
        <span>Built for a more intentional day.</span>
        <div className="flex gap-5">
          <Link href="/privacy-policy" className="hover:text-foreground">
            Privacy
          </Link>
          <Link href="/terms-of-service" className="hover:text-foreground">
            Terms
          </Link>
          <Link href="/legal" className="hover:text-foreground">
            Legal
          </Link>
          <span>© {site.name}</span>
        </div>
      </footer>
    </main>
  );
}
