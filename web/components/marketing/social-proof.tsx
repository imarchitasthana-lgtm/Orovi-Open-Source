"use client";

import { ShieldCheck, Sparkles, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface Testimonial {
  quote: string;
  author: string;
  role: string;
  avatar?: string;
}

const testimonials: Testimonial[] = [
  {
    quote: "Orovi is the first app that actually knows my week — not what a generic assistant guesses.",
    author: "A.K.",
    role: "Early beta tester • Student, 21",
  },
  {
    quote: "Finally, screen time that shows patterns, not guilt. My focus sessions are 3x longer now.",
    author: "M.R.",
    role: "Founder • Product designer",
  },
  {
    quote: "The journal + AI combo means my reflections actually inform my next week. Game changer.",
    author: "J.L.",
    role: "Developer • Remote worker",
  },
];

export function SocialProof({
  className,
}: { className?: string } = {}) {
  return (
    <section
      className={cn(
        "relative overflow-hidden px-5 py-16 sm:px-8 sm:py-24",
        className
      )}
      aria-label="Social proof"
    >
      <div className="absolute inset-0 bg-gradient-to-b from-primary/10 via-transparent to-transparent pointer-events-none" />
      <div className="relative mx-auto max-w-4xl">
        <div className="grid gap-6 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <article
              key={i}
              className="group rounded-3xl border border-primary/30 bg-primary/[0.05] p-6 hover:border-primary/20 hover:bg-primary/[0.08] transition hover:-translate-y-1 shadow-sm hover:shadow-xl"
            >
              <blockquote className="text-lg leading-relaxed text-foreground text-balance">
                &ldquo;{t.quote}&rdquo;
              </blockquote>
              <footer className="mt-5 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-primary-foreground font-bold text-sm">
                  {t.author.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{t.author}</p>
                  <p className="text-xs text-muted-foreground">{t.role}</p>
                </div>
              </footer>
            </article>
          ))}
        </div>
        <div className="mt-10 text-center">
          <p className="text-sm font-medium text-muted-foreground/70">
            Join 2,000+ people building calmer weeks
          </p>
        </div>
      </div>
    </section>
  );
}