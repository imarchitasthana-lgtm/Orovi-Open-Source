import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/beta-events/route";
afterEach(() => vi.restoreAllMocks());
function request(body: unknown) {
  return new NextRequest("https://orovi.test/api/beta-events", {
    method: "POST",
    body: JSON.stringify(body),
  });
}
describe("anonymous beta diagnostics", () => {
  it("records only bounded event and source labels", async () => {
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    const response = await POST(request({ event: "success", source: "instagram" }));
    expect(response.status).toBe(204);
    expect(log).toHaveBeenCalledOnce();
    expect(JSON.parse(log.mock.calls[0]![0])).toEqual({
      category: "beta_funnel",
      version: "email-first-v1",
      event: "success",
      source: "instagram",
    });
  });
  it("rejects emails and unexpected properties without logging them", async () => {
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    expect(
      (await POST(request({ event: "view", source: "other", email: "private@example.com" })))
        .status,
    ).toBe(400);
    expect(log).not.toHaveBeenCalled();
  });
  it("rejects unknown event names", async () => {
    expect((await POST(request({ event: "anything", source: "other" }))).status).toBe(400);
  });
});
