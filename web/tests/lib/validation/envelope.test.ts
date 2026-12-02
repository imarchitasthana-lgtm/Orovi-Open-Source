import { describe, expect, it } from "vitest";

import { envelopeErrorSchema, envelopeSuccessSchema } from "@/lib/validation/envelope";
import { z } from "zod";

describe("envelopeSuccessSchema", () => {
  const payloadSchema = z.object({ id: z.string(), name: z.string() });

  it("parses a valid success envelope", () => {
    const schema = envelopeSuccessSchema(payloadSchema);
    const parsed = schema.safeParse({ data: { id: "1", name: "Ada" } });
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data).toEqual({ data: { id: "1", name: "Ada" } });
  });

  it("rejects a payload that does not match `data` shape", () => {
    const schema = envelopeSuccessSchema(payloadSchema);
    const parsed = schema.safeParse({ data: { id: 1 } }); // wrong types & missing field
    expect(parsed.success).toBe(false);
  });
});

describe("envelopeErrorSchema", () => {
  it("accepts every published Orovi error code", () => {
    for (const code of [
      "missing_token",
      "invalid_token",
      "task_not_found",
      "ai_unavailable",
      "ai_timeout",
      "validation_error",
      "internal_error",
    ] as const) {
      const parsed = envelopeErrorSchema.safeParse({
        error: { code, message: "boom", details: null },
      });
      expect(parsed.success).toBe(true);
    }
  });

  it("rejects an unknown code", () => {
    const parsed = envelopeErrorSchema.safeParse({
      error: { code: "made_up_code", message: "?", details: null },
    });
    expect(parsed.success).toBe(false);
  });
});
