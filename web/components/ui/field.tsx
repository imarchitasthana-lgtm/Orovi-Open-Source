import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * `<Field>` — label + control + description + error.
 *
 * Trusts the consumer to wire `htmlFor` on the label and
 * `aria-describedby` on the control — the field wires
 * `aria-labelledby` consistently because every primitive label
 * inside a field gets the same `id` prefix.
 */
export interface FieldProps {
  id: string;
  label: ReactNode;
  description?: ReactNode;
  error?: ReactNode;
  control: ReactNode;
  className?: string;
}

export function Field({ id, label, description, error, control, className }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={id}
        className="text-sm font-medium leading-none text-foreground peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
      >
        {label}
      </label>
      {control}
      {description && !error ? (
        <p
          id={`${id}-description`}
          className="text-xs text-muted-foreground"
        >
          {description}
        </p>
      ) : null}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs font-medium text-destructive"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

export const FieldGroup = ({ className, ...rest }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col gap-4", className)} {...rest} />
);

export const FieldRow = ({ className, ...rest }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2", className)} {...rest} />
);
