"use client";

import type { ReactNode } from "react";

import { Monitor, Smartphone, Tablet } from "lucide-react";

import { Button } from "@/components/ui/button";

export type DeviceType = "desktop" | "tablet" | "mobile";

export interface SecuritySession {
  id: string;
  deviceName: string;
  deviceType: DeviceType;
  location?: string;
  lastActive: string;
  isCurrent?: boolean;
}

interface SecuritySessionRowProps {
  session: SecuritySession;
  onRevoke: (id: string) => void;
  disabled?: boolean;
}

const deviceIcons: Record<DeviceType, ReactNode> = {
  desktop: <Monitor className="h-5 w-5" aria-hidden="true" />,
  tablet: <Tablet className="h-5 w-5" aria-hidden="true" />,
  mobile: <Smartphone className="h-5 w-5" aria-hidden="true" />,
};

/**
 * Security session row.
 *
 * Renders a single login session with device metadata, location,
 * last-active time, and a revoke action. The current device is
 * visually distinguished so users do not accidentally sign
 * themselves out.
 */
export function SecuritySessionRow({
  session,
  onRevoke,
  disabled,
}: SecuritySessionRowProps) {
  return (
    <div
      className={
        "flex items-start gap-4 rounded-lg border border-border bg-card p-4 data-[current=true]:border-primary/30 data-[current=true]:bg-primary/5"
      }
      data-current={session.isCurrent}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
        {deviceIcons[session.deviceType]}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-medium text-foreground">{session.deviceName}</h3>
          {session.isCurrent ? (
            <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
              Current
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {[session.location, `Last active ${session.lastActive}`]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <div className="shrink-0">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onRevoke(session.id)}
          disabled={disabled || session.isCurrent}
        >
          Revoke
        </Button>
      </div>
    </div>
  );
}
