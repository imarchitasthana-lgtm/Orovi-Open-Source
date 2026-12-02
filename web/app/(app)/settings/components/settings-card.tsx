import type { ReactNode } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

interface SettingsCardProps {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

/**
 * Card wrapper for a coherent group of settings.
 *
 * Keeps related controls grouped without adding another heavy outer box
 * to every settings page.
 */
export function SettingsCard({ title, description, children, className }: SettingsCardProps) {
  return (
    <Card variant="flat" className={cn("overflow-hidden", className)}>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className="divide-y divide-border">{children}</CardContent>
    </Card>
  );
}
