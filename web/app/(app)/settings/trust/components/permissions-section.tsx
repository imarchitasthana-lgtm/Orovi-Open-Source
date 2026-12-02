"use client";

import { useEffect, useState } from "react";
import { Bell, Calendar, Camera, Contact, MapPin, Mic, Shield } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import type { Permission, PermissionType } from "@/lib/api/privacy";
import { listPermissions } from "@/lib/api/privacy";

import { SettingsCard } from "../../components/settings-card";

const permissionIcons: Record<PermissionType, React.ReactNode> = {
  microphone: <Mic className="h-5 w-5" aria-hidden="true" />,
  notifications: <Bell className="h-5 w-5" aria-hidden="true" />,
  storage: <Shield className="h-5 w-5" aria-hidden="true" />,
  camera: <Camera className="h-5 w-5" aria-hidden="true" />,
  calendar: <Calendar className="h-5 w-5" aria-hidden="true" />,
  contacts: <Contact className="h-5 w-5" aria-hidden="true" />,
  location: <MapPin className="h-5 w-5" aria-hidden="true" />,
};

function StatusBadge({ status }: { status: Permission["status"] }) {
  switch (status) {
    case "granted":
      return <Badge variant="success">Granted</Badge>;
    case "denied":
      return <Badge variant="destructive">Denied</Badge>;
    case "prompt":
      return <Badge variant="warning">Not requested</Badge>;
    case "unsupported":
      return <Badge variant="secondary">Unavailable</Badge>;
    default:
      return null;
  }
}

/**
 * Permissions Center.
 *
 * Shows every device/system permission Orovi may request, why it is
 * needed, and how to change it.
 */
export function PermissionsSection() {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const data = await listPermissions();
      if (!cancelled) {
        setPermissions(data);
        setLoading(false);
      }
    }

    void load().catch(() => {
      if (!cancelled) {
        setError(true);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading permissions...</p>;
  }

  if (error)
    return <p role="alert">Unable to read browser permissions. Reload this page to try again.</p>;

  if (permissions.length === 0) {
    return (
      <EmptyState
        title="No permissions"
        description="Orovi has not requested any device permissions."
        icon={Shield}
      />
    );
  }

  return (
    <div className="space-y-6">
      <SettingsCard
        title="Permissions"
        description="Control what Orovi can access on your device. To change access, open your browser’s site controls beside the address bar. Unavailable means this browser does not report that permission."
      >
        <ul className="divide-y divide-border">
          {permissions.map((permission) => (
            <li
              key={permission.id}
              className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-md bg-secondary p-2 text-muted-foreground">
                  {permissionIcons[permission.type]}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium capitalize text-foreground">
                      {permission.type}
                    </p>
                    <StatusBadge status={permission.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">{permission.reason}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </SettingsCard>
    </div>
  );
}
