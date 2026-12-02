"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";

import { BrandMark } from "@/components/ui/brand-mark";
import { Button } from "@/components/ui/button";
import { Inline } from "@/components/layout/stack";
import { cn } from "@/lib/utils/cn";
import { site } from "@/config/site";

/** Hidden anchors are owned by the footer rails (`#how-it-works`) so a
 *  click on the nav link scrolls to the closing proof, not to the
 *  top of the hero. Keeping the nav to one link avoids colliding
 *  destination IDs (the trust line, the footer Privacy policy,
 *  and the hero column are all separate). */
const NAV_LINKS: ReadonlyArray<{ label: string; href: string }> = [
  { label: "How it works", href: "/#how-it-works" },
];

export function LandingNav() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header
      className="sticky top-0 z-40 w-full border-b border-border/40 bg-background/70 backdrop-blur"
      role="banner"
    >
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center gap-6 px-6 sm:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 text-foreground"
          aria-label={`${site.name} home`}
        >
          <BrandMark size={26} className="text-foreground" />
          <span className="font-semibold tracking-tight">{site.name}</span>
        </Link>

        <nav
          aria-label="Landing"
          className="hidden flex-1 items-center justify-center gap-8 md:flex"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-3 md:flex">
          <Link
            href="/login"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Sign in
          </Link>
          <Button asChild size="sm" iconLabel="Get started with Orovi">
            <Link href="/dashboard">
              <span>Get started</span>
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <button
          type="button"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="ml-auto inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:hidden"
        >
          {mobileOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>

      <div
        id="landing-mobile-menu"
        className={cn(
          "md:hidden",
          "border-t border-border/40 bg-background/95",
          mobileOpen ? "block" : "hidden",
        )}
      >
        <Inline
          gap="md"
          align="center"
          justify="between"
          className="mx-auto w-full max-w-[1440px] flex-wrap px-6 py-4 [&>*]:min-h-[44px]"
        >
          <div className="flex w-full flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="min-h-[44px] rounded-lg px-3 py-2 text-base font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </a>
            ))}
          </div>
          <div className="flex w-full items-center justify-between gap-3 border-t border-border/40 pt-3">
            <Link
              href="/login"
              className="min-h-[44px] flex-1 rounded-lg px-3 py-2 text-base font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              onClick={() => setMobileOpen(false)}
            >
              Sign in
            </Link>
            <Button
              asChild
              className="flex-1"
              iconLabel="Get started with Orovi"
            >
              <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
                <span>Get started</span>
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </Inline>
      </div>
    </header>
  );
}
