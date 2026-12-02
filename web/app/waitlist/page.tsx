import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/ui/brand-mark";
import { BetaSignupForm } from "@/components/waitlist/beta-signup-form";
import { ProductDetails } from "@/components/marketing/product-details";

const title = "Orovi beta — connect your goals to today";
const description =
  "Connect goals, weekly outcomes, daily actions, and evidence of progress. See Orovi and join the beta list with just your email. No password or card needed to join.";
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  openGraph: { title, description, url: "/waitlist" },
  twitter: { title, description },
};

export default function WaitlistPage() {
  return (
    <main id="orovi-main" className="orovi-landing min-h-svh bg-background text-foreground">
      <div className="mx-auto max-w-5xl px-6 py-6 sm:py-10">
        <nav
          className="flex items-center justify-between gap-4 text-sm"
          aria-label="Waitlist navigation"
        >
          <Link href="/" className="flex items-center gap-2 text-lg font-semibold">
            <BrandMark size={28} />
            Orovi
          </Link>
          <a href="#see-orovi" className="text-primary underline underline-offset-4">
            See the app
          </a>
        </nav>
        <section
          className="grid items-start gap-8 pb-12 pt-8 md:grid-cols-[1.1fr_1fr] md:gap-12 md:py-16"
          aria-labelledby="beta-title"
        >
          <div>
            <p className="mb-3 text-xs font-medium uppercase tracking-[.16em] text-primary">
              The Orovi beta
            </p>
            <h1
              id="beta-title"
              className="landing-headline text-4xl leading-tight tracking-tight sm:text-5xl"
            >
              Your goals. Your week.
              <br />
              <span className="text-primary">One clearer day.</span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">
              Connect your goals to weekly outcomes, daily actions, and evidence of progress.
              Keep planning and reflection together, with AI help when you ask. Join the list for
              beta updates.
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              Free during beta. Built for your everyday life.
            </p>
          </div>
          <div
            id="join-beta"
            className="scroll-mt-6 rounded-2xl border border-border bg-card p-5 sm:p-6"
          >
            <BetaSignupForm />
          </div>
        </section>
        <div id="see-orovi" className="scroll-mt-6">
          <ProductDetails />
        </div>
        <section className="py-12 text-center" aria-label="Join Orovi">
          <h2 className="landing-headline text-3xl">Make room for what matters.</h2>
          <a href="#join-beta" className="landing-button mt-5 px-6 py-3.5">
            Join the beta list
          </a>
          <p className="mt-4 text-sm text-muted-foreground">
            Ready to explore now?{" "}
            <Link href="/signup" className="text-primary underline underline-offset-4">
              Create a free beta account
            </Link>
            .
          </p>
        </section>
        <footer className="flex flex-wrap justify-between gap-4 border-t border-border py-6 text-xs text-muted-foreground">
          <span>Orovi · Still growing, with your feedback.</span>
          <div className="flex gap-5">
            <Link href="/privacy-policy">Privacy</Link>
            <Link href="/terms-of-service">Terms</Link>
            <Link href="/login">Sign in</Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
