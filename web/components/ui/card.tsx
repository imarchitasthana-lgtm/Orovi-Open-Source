import { forwardRef, type HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * Orovi `<Card>` family.
 *
 * Composition: every Card has slots — `CardHeader`, `CardTitle`,
 * `CardDescription`, `CardContent`, `CardFooter`, and a
 * `CardAction` for top-right corner buttons (close, kebab menu).
 * Avoid setting the visual style of slot children inline; the
 * composition contract keeps the dashboard consistent.
 *
 * A Card is a `panel` surface by default. Use `panel-elevated` for
 * modal/dropdown emphasis, or `flat` when a page section should
 * breathe without another outer box.
 */
export const Card = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement> & { variant?: "panel" | "panel-elevated" | "flat" }>(
  ({ className, variant = "panel", ...props }, ref) => (
    <div
      ref={ref}
      data-variant={variant}
      className={cn(
        "rounded-xl text-card-foreground transition-colors duration-200 ease-out",
        variant === "panel" && "border border-border bg-card",
        variant === "panel-elevated" && "border border-border bg-card shadow-elevation3",
        variant === "flat" && "rounded-none border-0 bg-transparent shadow-none",
        className,
      )}
      {...props}
    />
  ),
);
Card.displayName = "Card";

export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex flex-col gap-1 p-6 pb-3", className)} {...props} />
  ),
);
CardHeader.displayName = "CardHeader";

export const CardTitle = forwardRef<HTMLHeadingElement, HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3 ref={ref} className={cn("text-base font-semibold leading-tight tracking-tight text-foreground", className)} {...props} />
  ),
);
CardTitle.displayName = "CardTitle";

export const CardDescription = forwardRef<HTMLParagraphElement, HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn("text-sm text-muted-foreground", className)} {...props} />
  ),
);
CardDescription.displayName = "CardDescription";

export const CardAction = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("absolute right-5 top-5 flex items-center", className)} {...props} />
  ),
);
CardAction.displayName = "CardAction";

export const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex flex-col gap-3 p-6 pt-3", className)} {...props} />
  ),
);
CardContent.displayName = "CardContent";

export const CardFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex items-center justify-between gap-3 p-6 pt-3", className)} {...props} />
  ),
);
CardFooter.displayName = "CardFooter";
