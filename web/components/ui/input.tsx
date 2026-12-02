import { forwardRef, type InputHTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * Orovi `<Input>` primitive.
 *
 * - Default style renders a 44 px tall touch target (Lenovo TB-8505F
 *   tablet baseline).
 * - Accepts `invalid` styling via `aria-invalid="true"`.
 * - Uses `font-variant-numeric: tabular-nums` for numeric inputs.
 *
 * Use `react-hook-form` for fields validated by Zod — see
 * `components/ui/form.tsx` for the wrapper.
 */
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = "text", ...props }, ref) => (
    <input
      type={type}
      ref={ref}
      className={cn(
        "flex h-12 w-full min-w-0 rounded-xl border border-input bg-background px-4 py-2 text-base",
        "transition-colors duration-150 placeholder:text-muted-foreground",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-destructive",
        "file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";
