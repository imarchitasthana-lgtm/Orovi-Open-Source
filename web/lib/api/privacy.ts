import { isoDateTimeSchema } from "@/lib/validation/common";
import { z } from "zod";
import { apiCall } from "./client";

/**
 * Orovi — Trust & Privacy domain types and API.
 *
 * All user records are retrieved from authenticated hub endpoints.
 */

// ---------------------------------------------------------------------------
// AI Memory
// ---------------------------------------------------------------------------

export const memorySourceSchema = z.enum([
  "conversation",
  "journal",
  "reading",
  "task",
  "goal",
  "manual",
  "imported",
]);

export const aiMemorySchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string(),
  source: memorySourceSchema,
  created_at: isoDateTimeSchema,
  last_used_at: isoDateTimeSchema.nullable(),
  importance: z.number().min(0).max(1),
  reason: z.string().nullable(),
  tags: z.array(z.string()),
  archived: z.boolean().default(false),
});

export type MemorySource = z.infer<typeof memorySourceSchema>;
export type AIMemory = z.infer<typeof aiMemorySchema>;

export interface MemoryUpdateInput {
  title?: string;
  description?: string;
  tags?: string[];
}

// ---------------------------------------------------------------------------
// Privacy preferences
// ---------------------------------------------------------------------------

export const privacyPreferencesSchema = z.object({
  ai_memory_enabled: z.boolean(),
  remember_conversations: z.boolean(),
  remember_journal_entries: z.boolean(),
  remember_reading_activity: z.boolean(),
  remember_completed_tasks: z.boolean(),
  remember_goals: z.boolean(),
  private_conversations_default: z.boolean(),
  incognito_sessions_enabled: z.boolean(),
  temporary_chat_default: z.boolean(),
  privacy_mode: z.enum(["standard", "private", "memory_disabled", "offline"]),
});

export type PrivacyPreferences = z.infer<typeof privacyPreferencesSchema>;
export type PrivacyMode = PrivacyPreferences["privacy_mode"];

// ---------------------------------------------------------------------------
// Data dashboard
// ---------------------------------------------------------------------------

export const dataCategorySchema = z.object({
  id: z.string(),
  label: z.string(),
  count: z.number().int().min(0),
  size_bytes: z.number().int().min(0).nullable(),
  last_updated: isoDateTimeSchema.nullable(),
});

export const dataDashboardSchema = z.object({
  categories: z.array(dataCategorySchema),
  total_size_bytes: z.number().int().min(0).nullable(),
  ai_memory_count: z.number().int().min(0),
  storage_supported: z.boolean(),
});

export type DataCategory = z.infer<typeof dataCategorySchema>;
export type DataDashboard = z.infer<typeof dataDashboardSchema>;

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

export const exportFormatSchema = z.enum(["json", "csv", "markdown", "pdf"]);
export type ExportFormat = z.infer<typeof exportFormatSchema>;

export const exportStatusSchema = z.enum(["pending", "processing", "ready", "failed"]);
export type ExportStatus = z.infer<typeof exportStatusSchema>;

export const dataExportSchema = z.object({
  id: z.string().uuid(),
  scope: z.string(),
  format: exportFormatSchema,
  status: exportStatusSchema,
  created_at: isoDateTimeSchema,
  completed_at: isoDateTimeSchema.nullable(),
  download_url: z.string().url().nullable(),
  size_bytes: z.number().int().min(0).nullable(),
  content: z.record(z.string(), z.unknown()).optional(),
});

export type DataExport = z.infer<typeof dataExportSchema>;

// ---------------------------------------------------------------------------
// Permissions
// ---------------------------------------------------------------------------

export const permissionTypeSchema = z.enum([
  "microphone",
  "notifications",
  "storage",
  "camera",
  "calendar",
  "contacts",
  "location",
]);

export const permissionStatusSchema = z.enum(["granted", "denied", "prompt", "unsupported"]);

export const permissionSchema = z.object({
  id: z.string(),
  type: permissionTypeSchema,
  status: permissionStatusSchema,
  requested_at: isoDateTimeSchema.nullable(),
  last_used_at: isoDateTimeSchema.nullable(),
  reason: z.string(),
});

export type PermissionType = z.infer<typeof permissionTypeSchema>;
export type PermissionStatus = z.infer<typeof permissionStatusSchema>;
export type Permission = z.infer<typeof permissionSchema>;

// ---------------------------------------------------------------------------
// Transparency snapshot ("What Orovi Knows")
// ---------------------------------------------------------------------------

export const knownItemSchema = z.object({
  id: z.string().uuid(),
  category: z.enum(["goal", "project", "book", "preference", "routine", "context"]),
  title: z.string(),
  description: z.string(),
  source: z.string(),
  created_at: isoDateTimeSchema,
  why_it_matters: z.string(),
});

export type KnownItem = z.infer<typeof knownItemSchema>;

// ---------------------------------------------------------------------------
// Data ownership / storage preferences
// ---------------------------------------------------------------------------

export const storageLocationSchema = z.enum([
  "local",
  "cloud",
  "local_and_cloud",
  "not_stored",
  "device_only",
]);

export type StorageLocation = z.infer<typeof storageLocationSchema>;

export const storageCategorySchema = z.object({
  id: z.string(),
  label: z.string(),
  description: z.string(),
  current_location: storageLocationSchema,
  supported_locations: z.array(storageLocationSchema),
  size_bytes: z.number().int().min(0).nullable(),
  item_count: z.number().int().min(0).nullable(),
  last_synced_at: isoDateTimeSchema.nullable(),
});

export type StorageCategory = z.infer<typeof storageCategorySchema>;

export const storagePreferencesSchema = z.object({
  journal_location: storageLocationSchema,
  tasks_location: storageLocationSchema,
  goals_location: storageLocationSchema,
  reading_location: storageLocationSchema,
  ai_memory_location: storageLocationSchema,
  conversations_location: storageLocationSchema,
  preferences_location: storageLocationSchema,
  attachments_location: storageLocationSchema,
});

export type StoragePreferences = z.infer<typeof storagePreferencesSchema>;


const root = "/api/v1/privacy";
export function listMemories(signal?: AbortSignal): Promise<AIMemory[]> {
  return apiCall<AIMemory[]>({ path: `${root}/memories`, schema: z.array(aiMemorySchema), signal });
}
export async function searchMemories(query: string, options: { source?: MemorySource; minImportance?: number } = {}, signal?: AbortSignal): Promise<AIMemory[]> {
  const rows = await listMemories(signal);
  const needle = query.toLowerCase();
  return rows.filter(m => (!options.source || m.source === options.source) &&
    (options.minImportance === undefined || m.importance >= options.minImportance) &&
    `${m.title} ${m.description} ${m.tags.join(" ")}`.toLowerCase().includes(needle));
}
export async function getMemory(id: string, signal?: AbortSignal): Promise<AIMemory | null> {
  return (await listMemories(signal)).find(m => m.id === id) ?? null;
}
export function updateMemory(id: string, input: MemoryUpdateInput, signal?: AbortSignal): Promise<AIMemory> {
  return apiCall<AIMemory>({ path: `${root}/memories/${id}`, method: "PATCH", body: input, schema: aiMemorySchema, signal });
}
export async function deleteMemory(id: string, signal?: AbortSignal): Promise<void> {
  await apiCall({ path: `${root}/memories/${id}`, method: "DELETE", schema: z.object({ deleted: z.boolean() }), signal });
}
export async function clearAllMemories(signal?: AbortSignal): Promise<void> {
  await deleteCategory("ai_memory", signal);
}
export function archiveMemory(id: string, signal?: AbortSignal): Promise<AIMemory> {
  return apiCall<AIMemory>({ path: `${root}/memories/${id}`, method: "PATCH", body: { archived: true }, schema: aiMemorySchema, signal });
}
export async function disableSimilarMemories(id: string, signal?: AbortSignal): Promise<number> {
  const rows = await listMemories(signal);
  const original = rows.find(m => m.id === id);
  if (!original) return 0;
  const matches = rows.filter(m => m.id !== id && m.tags.some(t => original.tags.includes(t)));
  for (const memory of matches) await archiveMemory(memory.id, signal);
  return matches.length;
}
export function getPrivacyPreferences(signal?: AbortSignal): Promise<PrivacyPreferences> {
  return apiCall({ path: `${root}/preferences`, schema: privacyPreferencesSchema, signal });
}
export function updatePrivacyPreferences(input: Partial<PrivacyPreferences>, signal?: AbortSignal): Promise<PrivacyPreferences> {
  return apiCall({ path: `${root}/preferences`, method: "PATCH", body: input, schema: privacyPreferencesSchema, signal });
}
export function getDataDashboard(signal?: AbortSignal): Promise<DataDashboard> {
  return apiCall({ path: `${root}/dashboard`, schema: dataDashboardSchema, signal });
}
const storedExportSchema = dataExportSchema.extend({ content: z.record(z.string(), z.unknown()) });
function downloadable(item: z.infer<typeof storedExportSchema>): DataExport {
  return { ...item, size_bytes: new Blob([JSON.stringify(item.content, null, 2)]).size };
}
export async function requestExport(scope: string, format: ExportFormat, signal?: AbortSignal): Promise<DataExport> {
  return downloadable(await apiCall({ path: `${root}/exports`, method: "POST", body: { scope, format }, schema: storedExportSchema, signal }));
}
export async function listExports(signal?: AbortSignal): Promise<DataExport[]> {
  return (await apiCall({ path: `${root}/exports`, schema: z.array(storedExportSchema), signal })).map(downloadable);
}
export async function listPermissions(signal?: AbortSignal): Promise<Permission[]> {
  const permissions: Permission[] = [];
  for (const type of ["microphone", "notifications", "camera", "geolocation"] as const) {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    let status: PermissionStatus = "unsupported";
    if (typeof navigator !== "undefined" && navigator.permissions) {
      try { status = (await navigator.permissions.query({ name: type as PermissionName })).state; } catch { /* Browser does not expose this permission. */ }
    }
    permissions.push({ id: `perm-${type}`, type: type === "geolocation" ? "location" : type,
      status, requested_at: null, last_used_at: null, reason: "Managed by your browser's site permissions." });
  }
  return permissions;
}
export async function updatePermission(_id: string, _status: PermissionStatus, _signal?: AbortSignal): Promise<Permission> {
  throw new Error("Change this permission in your browser's site settings.");
}
export async function getKnownItems(signal?: AbortSignal): Promise<KnownItem[]> {
  return (await listMemories(signal)).map(m => ({ id: m.id, category: "context", title: m.title,
    description: m.description, source: m.source, created_at: m.created_at, why_it_matters: m.reason ?? "Available to the assistant when memory is enabled." }));
}
export async function removeKnownItem(id: string, signal?: AbortSignal): Promise<void> {
  await deleteMemory(id, signal);
}
export async function getStoragePreferences(signal?: AbortSignal): Promise<StoragePreferences> {
  return apiCall({ path: `${root}/storage`, schema: storagePreferencesSchema, signal });
}
export async function updateStoragePreferences(input: Partial<StoragePreferences>, signal?: AbortSignal): Promise<StoragePreferences> {
  const current = await getStoragePreferences(signal);
  if (Object.entries(input).some(([key, value]) => current[key as keyof StoragePreferences] !== value)) {
    throw new Error("Storage location follows this hub's deployment. Per-category relocation is unavailable.");
  }
  return current;
}
export async function listStorageCategories(signal?: AbortSignal): Promise<StorageCategory[]> {
  const [data, prefs] = await Promise.all([getDataDashboard(signal), getStoragePreferences(signal)]);
  return data.categories.filter(c => `${c.id === "memories" ? "ai_memory" : c.id}_location` in prefs).map(c => {
    const key = `${c.id === "memories" ? "ai_memory" : c.id}_location` as keyof StoragePreferences;
    return { id: c.id === "memories" ? "ai_memory" : c.id, label: c.label, description: "Stored by your configured hub.",
      current_location: prefs[key], supported_locations: [prefs[key]], size_bytes: c.size_bytes,
      item_count: c.count, last_synced_at: null };
  });
}
export function exportCategory(categoryId: string, format: ExportFormat = "json", signal?: AbortSignal): Promise<DataExport> {
  return requestExport(categoryId, format, signal);
}
export async function deleteCategory(categoryId: string, signal?: AbortSignal): Promise<void> {
  await apiCall({ path: `${root}/data/${categoryId}`, method: "DELETE", schema: z.object({ deleted: z.boolean() }), signal });
  if (typeof window !== "undefined") {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith("orovi.") && !key.startsWith("orovi.session.")) window.localStorage.removeItem(key);
    }
    window.dispatchEvent(new Event("orovi:data-deleted"));
  }
}
