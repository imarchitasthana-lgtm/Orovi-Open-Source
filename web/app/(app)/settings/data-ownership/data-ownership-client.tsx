"use client";

import { useEffect, useState } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  BookOpen,
  Box,
  Check,
  Cloud,
  Database,
  FolderOpen,
  HardDrive,
  MessageSquare,
  Settings2,
  Shield,
  Smartphone,
  Sparkles,
  Target,
  Trash2,
  User,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toast-helpers";
import type {
  StorageCategory,
  StorageLocation,
  StoragePreferences,
} from "@/lib/api/privacy";
import {
  deleteCategory,
  exportCategory,
  getStoragePreferences,
  listStorageCategories,
  updateStoragePreferences,
} from "@/lib/api/privacy";
import { formatBytes } from "@/lib/utils/number";

import { SettingsSection } from "../components/settings-section";
import { SettingsCard } from "../components/settings-card";

const locationIcons: Record<StorageLocation, React.ReactNode> = {
  local: <HardDrive className="h-4 w-4" aria-hidden="true" />,
  cloud: <Cloud className="h-4 w-4" aria-hidden="true" />,
  local_and_cloud: <Database className="h-4 w-4" aria-hidden="true" />,
  not_stored: <Shield className="h-4 w-4" aria-hidden="true" />,
  device_only: <Smartphone className="h-4 w-4" aria-hidden="true" />,
};

const locationLabels: Record<StorageLocation, string> = {
  local: "Local only",
  cloud: "Cloud only",
  local_and_cloud: "Local + Cloud",
  not_stored: "Not stored",
  device_only: "This device only",
};

const categoryIcon: Record<string, React.ReactNode> = {
  journal: <BookOpen className="h-5 w-5" aria-hidden="true" />,
  tasks: <Check className="h-5 w-5" aria-hidden="true" />,
  goals: <Target className="h-5 w-5" aria-hidden="true" />,
  reading: <FolderOpen className="h-5 w-5" aria-hidden="true" />,
  ai_memory: <Sparkles className="h-5 w-5" aria-hidden="true" />,
  conversations: <MessageSquare className="h-5 w-5" aria-hidden="true" />,
  preferences: <Settings2 className="h-5 w-5" aria-hidden="true" />,
  attachments: <Box className="h-5 w-5" aria-hidden="true" />,
  account: <User className="h-5 w-5" aria-hidden="true" />,
};

function isLocation(value: string): value is StorageLocation {
  return [
    "local",
    "cloud",
    "local_and_cloud",
    "not_stored",
    "device_only",
  ].includes(value as StorageLocation);
}

/**
 * Data Ownership Center (client).
 *
 * Shows who owns the user's data, where each category lives, and lets the
 * user change storage location when the implementation supports it.
 */
export function DataOwnershipClient() {
  const [categories, setCategories] = useState<StorageCategory[]>([]);
  const [prefs, setPrefs] = useState<StoragePreferences | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listStorageCategories(), getStoragePreferences()]).then(
      ([cats, p]) => {
        if (!cancelled) {
          setCategories(cats);
          setPrefs(p);
          setLoading(false);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLocationChange = async (
    category: StorageCategory,
    value: string,
  ) => {
    if (!isLocation(value) || !prefs) return;
    const key = `${category.id}_location` as keyof StoragePreferences;
    const next = { ...prefs, [key]: value } as StoragePreferences;
    setPrefs(next);
    setCategories((prev) =>
      prev.map((c) =>
        c.id === category.id ? { ...c, current_location: value } : c,
      ),
    );
    try {
      const saved = await updateStoragePreferences({ [key]: value });
      setPrefs(saved);
      toast.success(`${category.label} storage updated`);
    } catch {
      setPrefs(prefs);
      toast.error(`${category.label} storage could not be updated`);
    }
  };

  const handleExport = async (category: StorageCategory) => {
    await exportCategory(category.id, "json");
    toast.success(`Export requested for ${category.label}`, {
      description: "You will be notified when it is ready.",
    });
  };

  const handleDelete = async (category: StorageCategory) => {
    await deleteCategory(category.id);
    toast.success(`${category.label} data deleted`, {
      description: "This action was processed immediately.",
    });
  };

  return (
    <div className="space-y-8">
      <SettingsSection
        title="Data Ownership"
        description="You own your data. See where each category lives, why it is stored, and how to move or remove it."
      />

      <SettingsCard
        title="You own your information"
        description="Orovi stores your data so it can help you. You can view, export, move, or delete any of it at any time."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-start gap-3 rounded-md border border-border/50 p-4">
            <User className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-foreground">Owned by you</p>
              <p className="text-xs text-muted-foreground">
                Your content stays your property. Orovi is only ever a steward.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-md border border-border/50 p-4">
            <ArrowDownToLine className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-foreground">Always portable</p>
              <p className="text-xs text-muted-foreground">
                Export any category in a common, open format whenever you want.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-md border border-border/50 p-4">
            <Shield className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-foreground">Transparent by default</p>
              <p className="text-xs text-muted-foreground">
                Nothing is hidden. Every category explains what it is and why it exists.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-md border border-border/50 p-4">
            <Trash2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-foreground">Removable</p>
              <p className="text-xs text-muted-foreground">
                Delete supported workspace categories here. Full account closure requires a request to Orovi.
              </p>
            </div>
          </div>
        </div>
      </SettingsCard>

      <SettingsCard
        title="Where your data lives"
        description="Each category shows its current storage location. When the implementation supports it, you can change where it is stored."
      >
        {loading || !prefs ? (
          <p className="text-sm text-muted-foreground">Loading storage information...</p>
        ) : (
          <ul className="divide-y divide-border">
            {categories.map((category) => (
              <li
                key={category.id}
                className="flex flex-col gap-4 py-5 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div className="mt-0.5 shrink-0 rounded-md bg-secondary p-2 text-muted-foreground">
                    {categoryIcon[category.id] ?? (
                      <Box className="h-5 w-5" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">
                      {category.label}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {category.description}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        {locationIcons[category.current_location]}
                        {locationLabels[category.current_location]}
                      </span>
                      {category.item_count !== null ? (
                        <span>· {category.item_count} items</span>
                      ) : null}
                      {category.size_bytes !== null ? (
                        <span>· {formatBytes(category.size_bytes)}</span>
                      ) : null}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <Select
                    value={category.current_location}
                    onValueChange={(value) => handleLocationChange(category, value)}
                    disabled={category.supported_locations.length <= 1}
                  >
                    <SelectTrigger className="w-[180px]">
                      <SelectValue>
                        <span className="flex items-center gap-2">
                          {locationIcons[category.current_location]}
                          {locationLabels[category.current_location]}
                        </span>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {category.supported_locations.map((loc) => (
                        <SelectItem key={loc} value={loc}>
                          <span className="flex items-center gap-2">
                            {locationIcons[loc]}
                            {locationLabels[loc]}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleExport(category)}
                  >
                    <ArrowDownToLine className="mr-2 h-4 w-4" aria-hidden="true" />
                    Export
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(category)}
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SettingsCard>

      <SettingsCard
        title="AI memory ownership"
        description="AI memories are derived from your activity. You can export them, delete them, or disable the feature entirely."
      >
        <div className="flex flex-col gap-4 rounded-md border border-border/50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">
              AI memories are your data
            </p>
            <p className="text-xs text-muted-foreground">
              Orovi only forms memories you allow, and every memory can be reviewed, exported,
              or removed.
            </p>
          </div>
          <Button variant="outline" size="sm" asChild>
            <a href="/settings/trust?tab=memory">
              Manage AI memories
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </a>
          </Button>
        </div>
      </SettingsCard>

      <SettingsCard
        title="Need everything?"
        description="Export supported workspace data or request full account closure."
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild>
            <a href="/settings/trust?tab=export">
              <ArrowDownToLine className="mr-2 h-4 w-4" aria-hidden="true" />
              Workspace export
            </a>
          </Button>
          <Button variant="outline" asChild>
            <a href="/settings/trust?tab=delete">
              <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
              Request account closure
            </a>
          </Button>
        </div>
      </SettingsCard>
    </div>
  );
}

