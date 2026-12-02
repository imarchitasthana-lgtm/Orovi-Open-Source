"use client";

import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export interface ConnectedService {
  id: string;
  name: string;
  icon: ReactNode;
  description: string;
  connected: boolean;
  lastSynced?: string;
}

interface ConnectedServiceCardProps {
  service: ConnectedService;
  onConnect: (id: string) => void;
  onDisconnect: (id: string) => void;
  disabled?: boolean;
}

/**
 * Connected service card.
 *
 * Displays a third-party integration (e.g. Google, Spotify) with a
 * clear connect/disconnect action. The card is intentionally simple:
 * real OAuth flows are backend-owned, so the UI only presents the
 * current state and a trigger to change it.
 */
export function ConnectedServiceCard({
  service,
  onConnect,
  onDisconnect,
  disabled,
}: ConnectedServiceCardProps) {
  return (
    <div
      className={cn(
        "flex items-start gap-4 rounded-lg border border-border bg-card p-4",
        disabled && "opacity-60 grayscale",
      )}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
        {service.icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium text-foreground">{service.name}</h3>
          {service.connected ? (
            <span className="text-xs font-medium text-success">Connected</span>
          ) : (
            <span className="text-xs text-muted-foreground">Not connected</span>
          )}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{service.description}</p>
        {service.lastSynced ? (
          <p className="mt-1 text-xs text-muted-foreground">Last synced {service.lastSynced}</p>
        ) : null}
      </div>
      <div className="shrink-0">
        {service.connected ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onDisconnect(service.id)}
            disabled={disabled}
          >
            Disconnect
          </Button>
        ) : (
          <Button size="sm" onClick={() => onConnect(service.id)} disabled={disabled}>
            Connect
          </Button>
        )}
      </div>
    </div>
  );
}
