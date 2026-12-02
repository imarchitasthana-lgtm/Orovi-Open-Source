import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, BookOpen, Sparkles, Check } from "lucide-react";
import { BrandMark } from "@/components/ui/brand-mark";
import { WorkspaceExample } from "@/components/marketing/workspace-example";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: { absolute: "Orovi — One Workspace for Tasks, Calendar, Journal & AI" },
  description:
    "Stop switching apps. Tasks, calendar, journal, goals, and AI assistant — all connected in one workspace.",
  alternates: { canonical: site.url },
};

const benefits = [
  {
    icon: CalendarDays,
    title: "Tasks + Calendar",
    description: "See your tasks and events together. Plan your day with real capacity.",
  },
  {
    icon: BookOpen,
    title: "Journal + Memory",
    description: "Write daily reflections. AI remembers what matters — only what you allow.",
  },
  {
    icon: Sparkles,
    title: "AI Assistant",
    description: "Ask for a daily plan, a summary, or a nudge. You decide what to keep.",
  },
];

export default function LandingPage() {
  return (
    <main id="orovi-main" className="orovi-landing min-h-svh bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-6 lg:px-10">
          <Link href="/" aria-label="Orovi home" className="flex items-center gap-2 text-xl font-semibold tracking-tight">
            <BrandMark size={32} />
            Orovi
          </Link>
          <nav aria-label="Landing" className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#how-it-works" className="hover:text-foreground">How it works</a>
            <Link href="/waitlist" className="hover:text-foreground">Join beta</Link>
          </nav>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hidden text-sm hover:underline sm:block">Sign in</Link>
            <Link href="/signup" className="landing-button px-4 py-2.5 text-sm">
              Start free <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-16 md:grid-cols-[1.1fr_.9fr] lg:gap-14 lg:px-10 lg:py-24" aria-labelledby="landing-title">
        <div>
          <p className="mb-4 flex items-center gap-2 text-xs font-medium uppercase tracking-[.16em] text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" /> One workspace. Everything connected.
          </p>
          <h1 id="landing-title" className="landing-headline text-5xl leading-[1.05] tracking-[-.04em] sm:text-6xl md:text-[3.2rem] lg:text-[4rem]">
            Tasks, calendar, journal, goals, AI.
            <br />
            <span className="text-primary">Finally in one place.</span>
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-muted-foreground">
            Stop switching between apps. Your tasks see your calendar. Your journal feeds your AI memory.
            Your goals guide your week. All in one workspace you control.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link href="/signup" className="landing-button px-6 py-3.5">
              Create free account <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <a href="#how-it-works" className="flex items-center gap-2 text-sm font-medium underline decoration-border underline-offset-4 hover:text-foreground">
              See how it works
            </a>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Free during beta. No card needed.</p>
        </div>
        <div className="min-w-0">
          <WorkspaceExample compact />
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Your workspace starts empty. Add your own tasks, events, and reflections.
          </p>
        </div>
      </section>

      <section id="features" className="border-y border-border bg-card px-6 py-16 lg:px-10 lg:py-24" aria-labelledby="features-title">
        <div className="mx-auto max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="mb-3 text-xs uppercase tracking-[.16em] text-primary">What's inside</p>
            <h2 id="features-title" className="landing-headline text-3xl tracking-tight sm:text-4xl">
              Everything you need. Nothing you don't.
            </h2>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
              Each feature works alone. Together, they connect automatically.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {benefits.map(({ icon: Icon, title, description }) => (
              <article key={title} className="border border-border rounded-xl p-6 transition-shadow hover:shadow-lg">
                <Icon size={24} strokeWidth={1.5} className="text-primary mb-4" aria-hidden="true" />
                <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="border-y border-border px-6 py-16 lg:px-10 lg:py-24" aria-labelledby="workflow-title">
        <div className="mx-auto max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="mb-3 text-xs uppercase tracking-[.16em] text-muted-foreground">A rhythm, not another system</p>
            <h2 id="workflow-title" className="landing-headline text-3xl tracking-tight sm:text-4xl">
              From a busy mind to a manageable day.
            </h2>
            <p className="mt-4 max-w-xs mx-auto text-sm leading-6 text-muted-foreground">
              Start with what's on your mind. Leave with a next step.
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            <article className="border-t border-border pt-6">
              <div className="flex items-center justify-between text-primary">
                <span className="text-xs tabular-nums">01</span>
                <Sparkles size={20} strokeWidth={1.5} aria-hidden="true" />
              </div>
              <h3 className="mt-6 text-lg font-semibold tracking-tight">Capture & connect</h3>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">Add a task, event, or thought. Link it to a goal, a time, or a life area.</p>
            </article>
            <article className="border-t border-border pt-6">
              <div className="flex items-center justify-between text-primary">
                <span className="text-xs tabular-nums">02</span>
                <CalendarDays size={20} strokeWidth={1.5} aria-hidden="true" />
              </div>
              <h3 className="mt-6 text-lg font-semibold tracking-tight">Plan with context</h3>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">See your week. AI suggests a daily plan using your calendar, capacity, and priorities.</p>
            </article>
            <article className="border-t border-border pt-6">
              <div className="flex items-center justify-between text-primary">
                <span className="text-xs tabular-nums">03</span>
                <BookOpen size={20} strokeWidth={1.5} aria-hidden="true" />
              </div>
              <h3 className="mt-6 text-lg font-semibold tracking-tight">Reflect & grow</h3>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">Write a journal entry. Review the week. Keep evidence. Shape what's next.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-6 py-16 md:grid-cols-2 md:gap-16 lg:px-10 lg:py-24" aria-labelledby="ai-title">
        <div>
          <p className="mb-4 flex items-center gap-2 text-xs uppercase tracking-[.14em] text-primary">
            <Sparkles size={15} aria-hidden="true" /> AI that respects your boundaries
          </p>
          <h2 id="ai-title" className="landing-headline text-3xl leading-tight tracking-tight sm:text-4xl">
            A thoughtful nudge.<br />The decision stays yours.
          </h2>
        </div>
        <div>
          <p className="text-base leading-7 text-muted-foreground">
            Ask the assistant to help you think through your day, summarize a week, or surface a memory.
            Review suggestions, keep what fits, carry on at your own pace.
          </p>
          <p className="mt-5 text-sm leading-6 text-muted-foreground">
            AI runs through a configured cloud provider. Your messages and permitted context are sent to that provider.
            Memory controls let you choose exactly which saved context it can use.
          </p>
          <Link href="/privacy-policy" className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary underline underline-offset-4">
            Read how your data is handled <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section id="support" className="border-y border-border bg-card px-6 py-16 lg:px-10 lg:py-24" aria-labelledby="support-title">
        <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-2 md:gap-16">
          <div>
            <h2 id="support-title" className="landing-headline text-3xl tracking-tight sm:text-4xl">
              A calmer workspace.<br />Built with your support.
            </h2>
            <p className="mt-5 max-w-md text-sm leading-7 text-muted-foreground">
              Orovi is free during beta. If you wish, an optional $7/month contribution helps
              support running costs and continued development.
            </p>
            <p className="mt-4 text-xs leading-6 text-muted-foreground">
              Support is optional and does not buy a subscription or guaranteed features.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-background p-6 sm:p-8">
            <p className="text-xs uppercase tracking-[.14em] text-muted-foreground">Start with Orovi</p>
            <p className="mt-4 text-3xl font-semibold tracking-tight">Free during beta</p>
            <ul className="my-7 space-y-4 text-sm">
              {[
                "Tasks, calendar, journal in one workspace",
                "AI assistant with memory you control",
                "Privacy-first: your data, your rules",
              ].map((text) => (
                <li key={text} className="flex items-center gap-3">
                  <Check size={16} className="text-primary" aria-hidden="true" />
                  {text}
                </li>
              ))}
            </ul>
            <Link href="/signup" className="landing-button w-full px-5 py-3">
              Find your next clear step <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-6 py-8 text-xs text-muted-foreground sm:flex-row lg:px-10">
        <div className="flex items-center gap-2">
          <BrandMark size={22} />
          <span>Orovi · One workspace. Everything connected.</span>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-6">
          <a
            href={site.social.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground"
            aria-label="Archit.10x on Instagram (opens in a new tab)"
          >
            Instagram · Archit.10x
          </a>
          <Link href="/login" className="hover:text-foreground">Sign in</Link>
          <Link href="/privacy-policy" className="hover:text-foreground">Privacy</Link>
          <Link href="/terms-of-service" className="hover:text-foreground">Terms</Link>
          <Link href="/legal" className="hover:text-foreground">All policies</Link>
          <Link href="/blog" className="hover:text-foreground">Blog</Link>
        </nav>
      </footer>
    </main>
  );
}
