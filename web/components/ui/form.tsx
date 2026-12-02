"use client";

import { forwardRef, type FormEvent, type FormHTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * Orovi `<Form>` — foundation scaffold.
 *
 * The hub's API is form-friendly: many mutations are GET-able
 * (PUT/PATCH/DELETE), the journal autosave is JSON, and the chat
 * request is JSON. The naive `<form>` works, but a primitive that
 * handles the busy/disabled state during a submit is universally
 * useful.
 *
 * A future iteration will wire this to `react-hook-form` + Zod so
 * schemas at the route layer validate client-side with the same
 * rules the backend enforces. For now, this primitive is plumbing
 * only.
 */
export interface FormProps extends Omit<FormHTMLAttributes<HTMLFormElement>, "onSubmit"> {
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
  busy?: boolean;
  children: ReactNode;
}

export const Form = forwardRef<HTMLFormElement, FormProps>(
  ({ onSubmit, busy, className, children, ...rest }, ref) => (
    <form
      ref={ref}
      noValidate
      aria-busy={busy || undefined}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.(event);
      }}
      className={cn("flex flex-col gap-4", className)}
      {...rest}
    >
      {children}
    </form>
  ),
);
Form.displayName = "Form";
