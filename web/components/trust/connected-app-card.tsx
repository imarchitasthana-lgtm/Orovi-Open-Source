import { Link2Off, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  CONNECTED_APP_SCOPE_LABEL,
  CONNECTED_APP_STATUS_LABEL,
} from "@/lib/trust/constants";
import type { ConnectedApp } from "@/lib/trust/types";

import { cn } from "@/lib/utils/cn";

/**
 * Connected-app card — one integration card. Tap "Disconnect"
 * to revoke access. The status pill drives the tone.
 */
export function ConnectedAppCard({
  app,
  onDisconnect,
  className,
}: {
  app: ConnectedApp;
  onDisconnect?(): void;
  className?: string;
}) {
  const statusTone =
    app.status === "active"
      ? "success"
      : app.status === "paused"
        ? "warning"
        : app.status === "expired"
          ? "destructive"
          : "outline";
  return (
    <article
      className={cn(
        "grid gap-3 rounded-xl border border-border bg-card/40 p-4",
        className,
      )}
      aria-label={`Connected app: ${app.name}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid gap-0.5">
          <p className="text-sm font-medium text-foreground">{app.name}</p>
          <p className="text-xs text-muted-foreground">
            Vendor: {app.vendor} · Scope:{" "}
            {CONNECTED_APP_SCOPE_LABEL[app.scope]}
          </p>
        </div>
        <Badge variant={statusTone} className="px-2 py-0.5">
          {CONNECTED_APP_STATUS_LABEL[app.status]}
        </Badge>
      </div>
      {app.data_shared.length > 0 ? (
        <div className="grid gap-1.5">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
            What's shared
          </p>
          <div className="flex flex-wrap gap-1.5">
            {app.data_shared.map((d) => (
              <Badge
                key={d}
                variant="outline"
                className="px-2 py-0.5 text-[10px]"
              >
                {d}
              </Badge>
            ))}
          </div>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-muted-foreground">
          Connected {app.connected_at_iso.split("T")[0]}
          {app.expires_at_iso
            ? ` · expires ${app.expires_at_iso.split("T")[0]}`
            : ""}
        </p>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] text-success">
            <ShieldCheck className="h-3.5 w-3.5" />
            Least-privilege
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 px-3 text-destructive hover:text-destructive"
            onClick={() => {
              if (onDisconnect) onDisconnect();
            }}
            aria-label={`Disconnect ${app.name}`}
          >
            <Link2Off className="h-3.5 w-3.5" />
            Disconnect
          </Button>
        </div>
      </div>
    </article>
  );
}
