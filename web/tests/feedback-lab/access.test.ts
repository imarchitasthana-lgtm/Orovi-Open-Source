import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET, POST } from "@/app/api/feedback-lab/route";
import { loginDestination } from "@/lib/auth/login-destination";

const firstUser = "b716f4bf-ff34-4b46-8af2-d023ef71a0c1";
const secondUser = "df915032-5d55-42e3-89cb-1f572613013c";
const fetchMock = vi.fn();
const request = (token?: string) => new Request("https://orovi.test/api/feedback-lab", {
  headers: token ? { Authorization: "Bearer " + token } : {},
});

beforeEach(() => {
  vi.stubEnv("SUPABASE_INTERNAL_URL", "");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://auth.example.test/");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "publishable-key");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("feedback lab account gate", () => {
  it("rejects missing credentials without serving the lab or calling Supabase", async () => {
    const response = await GET(request());
    expect(response.status).toBe(401);
    expect(await response.text()).not.toContain("decision workspace");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("rejects a forged or expired token", async () => {
    fetchMock.mockResolvedValue(Response.json({ message: "Invalid JWT" }, { status: 401 }));
    const response = await GET(request("forged-token"));
    expect(response.status).toBe(401);
    expect(await response.text()).not.toContain("<html");
  });

  it("rejects anonymous auth users even with an authenticated role", async () => {
    fetchMock.mockResolvedValue(Response.json({ id: firstUser, role: "authenticated", is_anonymous: true }));
    const response = await GET(request("anonymous-user-token"));
    expect(response.status).toBe(403);
    expect(await response.text()).not.toContain("<html");
  });

  it("verifies the account without serving the old lab or other people's reports", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ id: firstUser, role: "authenticated", is_anonymous: false }));
    const response = await GET(request("registered-user-token"));
    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload).toEqual({ accountId: firstUser });
    expect(fetchMock).toHaveBeenCalledWith("https://auth.example.test/auth/v1/user", expect.objectContaining({
      headers: { apikey: "publishable-key", Authorization: "Bearer registered-user-token" },
      cache: "no-store", redirect: "error",
    }));
    expect(response.headers.get("vary")).toBe("Authorization");
    fetchMock.mockResolvedValueOnce(Response.json({ id: secondUser, role: "authenticated" }));
    const other = await (await GET(request("another-user-token"))).json();
    expect(other).toEqual({ accountId: secondUser });
  });

  it.each(["unavailable", "malformed"])("fails closed when verification is %s", async (condition) => {
    fetchMock.mockResolvedValue(condition === "unavailable"
      ? Response.json({}, { status: 503 })
      : Response.json({ id: firstUser }));
    const response = await GET(request("valid-looking-token"));
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("<html");
  });

  it("fails closed when authentication configuration is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    expect((await GET(request("token"))).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("feedback submission", () => {
  const id = "e841e35d-a9cd-4e15-8b03-56cfa7d57464";
  const input = { id, message: "  My task did not save.  ", suggestion: "  Show a save confirmation.  " };
  const post = (body: unknown = input, token = "registered-token") => new Request("https://orovi.test/api/feedback-lab", {
    method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: JSON.stringify(body),
  });
  function verified() {
    fetchMock.mockResolvedValueOnce(Response.json({ id: firstUser, role: "authenticated", is_anonymous: false }));
  }
  it("rejects signed-out submissions before touching storage", async () => {
    expect((await POST(post(input, ""))).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("rejects anonymous accounts before touching storage", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ id: firstUser, role: "authenticated", is_anonymous: true }));
    expect((await POST(post())).status).toBe(403);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("saves trimmed feedback with ownership from verified auth, using the caller's token", async () => {
    verified(); fetchMock.mockResolvedValueOnce(new Response(null, { status: 201 }));
    const response = await POST(post());
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ sent: true, id });
    const [url, options] = fetchMock.mock.calls[1]!;
    expect(url).toBe("https://auth.example.test/rest/v1/feedback_reports");
    expect(options.headers.Authorization).toBe("Bearer registered-token");
    expect(JSON.parse(options.body)).toEqual({
      id, user_id: firstUser, message: "My task did not save.", suggestion: "Show a save confirmation.",
    });
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
  it("accepts only the complaint when the suggestion is omitted", async () => {
    verified(); fetchMock.mockResolvedValueOnce(new Response(null, { status: 201 }));
    expect((await POST(post({ id, message: "Broken" }))).status).toBe(201);
    expect(JSON.parse(fetchMock.mock.calls[1]![1].body).suggestion).toBeNull();
  });
  it.each([
    { id, message: "   " }, { id, message: "x".repeat(4001) },
    { id, message: "Broken", user_id: secondUser },
    { id: "bad-id", message: "Broken" }, { id, message: "Broken", suggestion: "x".repeat(2001) },
  ])("rejects invalid or spoofed input without writing to storage", async body => {
    verified();
    expect((await POST(post(body))).status).toBe(400);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("never claims success when storage is unavailable", async () => {
    verified(); fetchMock.mockResolvedValueOnce(Response.json({}, { status: 503 }));
    const response = await POST(post());
    expect(response.status).toBe(503);
    expect(await response.json()).not.toHaveProperty("sent");
  });
  it("confirms a saved retry without inserting a second report", async () => {
    verified(); fetchMock.mockResolvedValueOnce(Response.json({}, { status: 409 }));
    fetchMock.mockResolvedValueOnce(Response.json([{ id }]));
    expect((await POST(post())).status).toBe(201);
    expect(fetchMock.mock.calls[2]![0]).toContain("?select=id&id=eq." + id);
  });
  it("cannot confirm a conflicting ID owned by another user", async () => {
    verified(); fetchMock.mockResolvedValueOnce(Response.json({}, { status: 409 }));
    fetchMock.mockResolvedValueOnce(Response.json([]));
    expect((await POST(post())).status).toBe(409);
  });
});

describe("sign-in return path", () => {
  it("returns to the lab after sign-in", () => expect(loginDestination("?next=%2Ffeedback-lab")).toBe("/feedback-lab"));
  it.each(["", "?next=https://evil.example", "?next=//evil.example", "?next=/feedback-lab/../admin"])(
    "does not allow unsupported destinations: %s", search => expect(loginDestination(search)).toBe("/dashboard"),
  );
});
