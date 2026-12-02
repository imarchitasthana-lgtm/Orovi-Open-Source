import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/waitlist/route";

vi.mock("@/config/env", () => ({ hubUrl: "https://hub.orovi.test" }));
afterEach(() => vi.unstubAllGlobals());
let requestNumber = 0;
function request() {
  return new NextRequest("https://orovi.test/api/waitlist", {
    method: "POST",
    headers: { "x-forwarded-for": `192.0.2.${++requestNumber}` },
    body: JSON.stringify({ email: "tester@example.com" }),
  });
}

describe("beta signup upstream errors", () => {
  it.each([400, 422])(
    "preserves validation status %i without exposing backend details",
    async (status) => {
      vi.stubGlobal(
        "fetch",
        vi
          .fn()
          .mockResolvedValue(
            new Response(JSON.stringify({ error: { message: "private backend detail" } }), {
              status,
            }),
          ),
      );
      const response = await POST(request());
      expect(response.status).toBe(status);
      expect(await response.json()).toEqual({
        ok: false,
        error: "invalid_payload",
        message: "Please check your email and optional colour vote, then try again.",
      });
    },
  );
  it("preserves rate limiting and gives a retry interval", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 429 })));
    const response = await POST(request());
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("3600");
  });
  it("does not expose an upstream internal error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("database credentials", { status: 500 })),
    );
    const response = await POST(request());
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("database credentials");
  });
});
