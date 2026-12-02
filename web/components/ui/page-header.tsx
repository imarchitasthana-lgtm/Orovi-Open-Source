import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

import { Button } from "./button";

/**
 * Orovi `<PageHeader>` composite.
 *
 * Top-of-page heading with optional back link, title, description,
 * and action slot. Used on feature pages (Dashboard, Journal, etc.).
 */
export interface PageHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  title: ReactNode;
  /** Optional small icon rendered above the title to hint the surface. */
  eyebrowIcon?: ReactNode;
  /** Optional eyebrow label text rendered next to the eyebrow icon. */
  eyebrowLabel?: string;
  back?: {
    href: string;
    label?: string;
  };
  /** @deprecated Use `back` instead. */
  backHref?: string;
  description?: ReactNode;
  action?: ReactNode;
}

export function PageHeader({
  title,
  eyebrowIcon,
  eyebrowLabel,
  back,
  backHref,
  description,
  action,
  className,
  ...props
}: PageHeaderProps) {
  const backConfig = back ?? (backHref ? { href: backHref, label: "Back" } : undefined);
  return (
    <div className={cn("mb-6 space-y-4", className)} {...props}>
      {backConfig ? (
        <Button asChild variant="ghost" size="sm" className="-ml-2 h-auto px-2 py-1">
          <Link href={backConfig.href}>
            <ArrowLeft aria-hidden="true" className="mr-1 h-4 w-4" />
            {backConfig.label ?? "Back"}
          </Link>
        </Button>
      ) : null}
      <div className="flex flex-col gap-1 md:flex-row md:items-start md:justify-between md:gap-4">
        <div className="space-y-2">
          {(eyebrowIcon || eyebrowLabel) ? (
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {eyebrowIcon}
              {eyebrowLabel ? <span>{eyebrowLabel}</span> : null}
            </div>
          ) : null}
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            {title}
          </h1>
          {description ? (
            <p className="max-w-3xl text-base text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {action ? (
          <div className="flex shrink-0 items-center gap-2">{action}</div>
        ) : null}
      </div>
    </div>
  );
}
