import { z } from "zod";
import { apiCall } from "./client";

const preferencesSchema = z.record(z.string(), z.unknown());
export function getPreferences(signal?: AbortSignal): Promise<Record<string, unknown>> {
  return apiCall({ path: "/api/v1/preferences", schema: preferencesSchema, signal });
}
export function savePreferences(values: Record<string, unknown>): Promise<Record<string, unknown>> {
  return apiCall({ path: "/api/v1/preferences", method: "PATCH", body: { values }, schema: preferencesSchema });
}
