"use client";

import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { forwardRef, type ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * Orovi `<Button>` primitive.
 *
 * Variant matrix:
 *   - `variant` — visual role (default/secondary/outline/ghost/destructive/link)
 *   - `size`    — touch target (sm/default/lg/icon)
 *
 * Buttons render `<button>` by default; pass `asChild` to wrap a
 * consumer element (Next.js `<Link>`, etc.) so focus, type, and
 * aria semantics stay correct.
 *
 * Touch targets: the `sm` size is 36 px (acceptable for desktop
 * follow-actions only); `default` and `lg` meet the 44 px minimum
 * the Lenovo TB-8505F tablet requires per `axe-touch-target` rules.
 */
const buttonVariants = cva(
  cn(
    "inline-flex select-none items-center justify-center gap-2",
    "rounded-lg font-medium whitespace-nowrap",
    "transition-all duration-150 ease-out",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    "disabled:pointer-events-none disabled:opacity-50",
    "active:scale-[0.98]",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ),
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80 active:bg-secondary/70",
        outline:
          "border border-input bg-background hover:bg-accent hover:text-accent-foreground active:bg-accent/80",
        ghost:
          "hover:bg-accent hover:text-accent-foreground active:bg-accent/80",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90 active:bg-destructive/80",
        link:
          "text-primary underline-offset-4 hover:underline active:underline",
      },
      size: {
        sm: "h-9 px-3 text-sm [&_svg]:size-4",
        default: "h-11 px-4 text-base [&_svg]:size-5",
        lg: "h-12 px-6 text-base [&_svg]:size-5",
        icon: "h-11 w-11 p-0 [&_svg]:size-5",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Replace the rendered element so child owns the tag. */
  asChild?: boolean;
  /** Show a loading spinner and disable interaction. */
  loading?: boolean;
  /** When `size === "icon"` you MUST supply an `aria-label`. */
  iconLabel?: string;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild, loading, disabled, iconLabel, children, type, ...rest }, ref) => {
    const Comp = asChild ? Slot : "button";
    const isIconOnly = size === "icon";
    if (isIconOnly && !iconLabel && !rest["aria-label"]) {
      // Lint-friendly runtime nudge — surface in dev console, do not throw.
      if (process.env.NODE_ENV !== "production") {
        // eslint-disable-next-line no-console
        console.warn("<Button size=\"icon\"> requires `iconLabel` or `aria-label` for screen readers.");
      }
    }

    // Radix Slot requires a single React element child. When `asChild` is
    // true we must pass children through unchanged; we cannot also render a
    // loading spinner as a sibling.
    if (asChild) {
      return (
        <Comp
          ref={ref}
          data-loading={loading || undefined}
          aria-busy={loading || undefined}
          aria-label={iconLabel ?? rest["aria-label"]}
          className={cn(buttonVariants({ variant, size }), className)}
          {...rest}
        >
          {children}
        </Comp>
      );
    }

    return (
      <Comp
        ref={ref}
        data-loading={loading || undefined}
        type={type ?? "button"}
        aria-busy={loading || undefined}
        aria-label={iconLabel ?? rest["aria-label"]}
        disabled={disabled || loading}
        className={cn(buttonVariants({ variant, size }), className)}
        {...rest}
      >
        {loading ? <Loader2 aria-hidden="true" className="animate-spin" /> : null}
        {children}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
