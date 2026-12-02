import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

interface SettingsSectionProps {
  title: string;
  description?: string;
  children?: ReactNode;
  className?: string;
}

/**
 * Settings section heading.
 *
 * Provides consistent spacing and hierarchy for a group of related
 * preference controls. Use inside a settings page to break the form
 * into digestible categories.
 */
export function SettingsSection({ title, description, children, className }: SettingsSectionProps) {
  return (
    <section className={cn("space-y-4", className)}>
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">{title}</h2>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
