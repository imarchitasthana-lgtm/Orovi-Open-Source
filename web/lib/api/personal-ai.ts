import { z } from "zod";
import { apiCall } from "./client";

export const personalAiSchema = z.object({
  available: z.boolean(),
  configured: z.boolean(),
  enabled: z.boolean(),
  provider: z.enum(["openrouter", "nvidia", "groq"]).nullable(),
  model: z.string().nullable(),
  max_tokens: z.number(),
  verified_at: z.string().nullable(),
  revision: z.number(),
});
export type PersonalAI = z.infer<typeof personalAiSchema>;
export type PersonalAIInput = {
  provider: "openrouter" | "nvidia" | "groq";
  model: string;
  api_key?: string;
  enabled: boolean;
  max_tokens: number;
  revision: number;
};
const path = "/api/v1/ai/key";
export const getPersonalAI = (signal?: AbortSignal) =>
  apiCall({ path, schema: personalAiSchema, signal });
export const savePersonalAI = (body: PersonalAIInput) =>
  apiCall({ path, method: "PUT", body, schema: personalAiSchema });
export const removePersonalAI = (revision: number) =>
  apiCall({ path, method: "DELETE", query: { revision }, schema: personalAiSchema });
export const testPersonalAI = () =>
  apiCall({ path: `${path}/test`, method: "POST", schema: personalAiSchema });
