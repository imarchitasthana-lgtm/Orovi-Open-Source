import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils/cn";

import {
  itemsForCategory,
  type SettingsItem,
} from "../lib/registry";
import type { SettingsCategory } from "../lib/categories";

export interface SettingsCategoryCardProps {
  category: SettingsCategory;
  className?: string;
}

/**
 * Premium category card used on the SettingsHomeClient grid.
 *
 * Renders the category promise, the first four registry items as a
 * teaser list, and a primary CTA that lands on the most
 * representative item so the user always reaches a real page. The
 * whole tile is a `<section role="region">` for an accessible
 * landmark — assistive tech announces "Personalization settings
 * region" and screen-magnifier users get a visible boundary.
 */
export function SettingsCategoryCard({
  category,
  className,
}: SettingsCategoryCardProps) {
  const items = itemsForCategory(category.id);
  const primary = items[0];
  const teaser = items.slice(0, 4);
  const moreCount = Math.max(0, items.length - teaser.length);

  return (
    <section
      role="region"
      aria-label={`${category.label} settings`}
      data-category={category.id}
      className={cn(
        "group flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm",
        "transition-colors hover:border-primary/40",
        className,
      )}
    >
      <header className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {category.label}
        </p>
        <p className="text-sm text-muted-foreground">{category.description}</p>
      </header>

      {teaser.length > 0 ? (
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {teaser.map((it, idx) => (
            <li key={it.id} className="flex items-center gap-2">
              <span className="text-foreground/80">{it.label}</span>
              {idx < teaser.length - 1 || moreCount > 0 ? (
                <span aria-hidden="true" className="text-muted-foreground/40">
                  ·
                </span>
              ) : null}
            </li>
          ))}
          {moreCount > 0 ? (
            <li className="text-muted-foreground/70">+{moreCount} more</li>
          ) : null}
        </ul>
      ) : null}

      {primary ? (
        <PrimaryCta item={primary} />
      ) : (
        <p className="mt-auto text-xs text-muted-foreground/60">
          No items registered in this category yet.
        </p>
      )}
    </section>
  );
}

function PrimaryCta({ item }: { item: SettingsItem }) {
  return (
    <Link
      href={item.href}
      className={cn(
        "mt-auto inline-flex w-fit items-center gap-1 rounded-md px-2 py-1 text-xs font-medium",
        "text-primary transition-colors",
        "hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      )}
      aria-label={`Open ${item.label}`}
    >
      Open {item.label}
      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
    </Link>
  );
}
