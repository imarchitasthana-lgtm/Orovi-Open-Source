import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { ApiError } from "@/lib/api/errors";
import { apiCall } from "@/lib/api/client";
import { writeToken, clearToken } from "@/lib/auth/session";

// ``apiCall`` wraps the inner schema in ``envelopeSuccessSchema``
// inside the call site, so the schemas passed here describe ONLY
// the inner ``.data`` payload. The success envelope is verified
// by the runtime Zod parse.
const taskArraySchema = z.array(z.object({ id: z.string() }));
const unknownSchema = z.unknown();

const fetchMock = vi.fn<typeof fetch>();

// Real envelope shape (mirrors hub/src/orovi/presentation/api/responses.py):
// every successful response is wrapped as `{ data: payload }`. Errors are
// `{ error: { code, message, details } }`. This mock matches the success
// shape verbatim — the schema test below will detect any drift.
const okEnvelope = (data: unknown) => ({ data });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  clearToken();
});

describe("apiCall Authorization header injection", () => {
  it("attaches Bearer <token> when a token is in session storage", async () => {
    writeToken("hub-jwt-abc");
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify(okEnvelope([{ id: "t1" }])), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await apiCall({ path: "/api/v1/tasks", method: "GET", schema: taskArraySchema });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const callArgs = fetchMock.mock.calls[0];
    expect(callArgs).toBeDefined();
    const init = callArgs![1];
    expect(init).toBeDefined();
    const urlString = typeof callArgs![0] === "string" ? callArgs![0] : (callArgs![0] as URL).toString();
    expect(urlString).toContain("/api/v1/tasks");
    const headers = new Headers(init!.headers);
    expect(headers.get("Authorization")).toBe("Bearer hub-jwt-abc");
  });

  it("does not attach Authorization when no token is stored", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify(okEnvelope([])), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await apiCall({ path: "/api/v1/tasks", method: "GET", schema: taskArraySchema });

    const callArgs = fetchMock.mock.calls[0];
    expect(callArgs).toBeDefined();
    const init = callArgs![1];
    expect(init).toBeDefined();
    const headers = new Headers(init!.headers);
    expect(headers.has("Authorization")).toBe(false);
  });

  it("respects an authHeaderProvider override for tests", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify(okEnvelope(null)), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await apiCall({
      path: "/api/v1/auth/me",
      method: "GET",
      schema: unknownSchema,
      authHeaderProvider: () => ({ Authorization: "Bearer override-token" }),
    });

    const callArgs = fetchMock.mock.calls[0];
    expect(callArgs).toBeDefined();
    const init = callArgs![1];
    expect(init).toBeDefined();
    const headers = new Headers(init!.headers);
    expect(headers.get("Authorization")).toBe("Bearer override-token");
  });

  it("surfaces the api error envelope as an ApiError instance", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: "task_not_found",
            message: "No task with id 42",
            details: { task_id: "42" },
          },
        }),
        {
          status: 404,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );

    await expect(
      apiCall({ path: "/api/v1/tasks/42", method: "GET", schema: unknownSchema }),
    ).rejects.toBeInstanceOf(ApiError);
  });
});

describe("safe request recovery", () => {
  it.each(["POST", "PATCH", "PUT", "DELETE"] as const)(
    "does not replay %s when a saved response may have been lost",
    async (method) => {
      fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
      await expect(apiCall({ path: "/api/v1/tasks", method, schema: unknownSchema }))
        .rejects.toThrow("Failed to fetch");
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it("does not replay a write after a server error", async () => {
    fetchMock.mockResolvedValue(new Response("Unavailable", { status: 503 }));
    await expect(apiCall({ path: "/api/v1/tasks", method: "POST", schema: unknownSchema }))
      .rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("recovers a failed read with the same request id", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(new Response(JSON.stringify(okEnvelope([])), {
        headers: { "Content-Type": "application/json" },
      }));
    await expect(apiCall({ path: "/api/v1/tasks", schema: taskArraySchema })).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0]![1]!.headers).toEqual(fetchMock.mock.calls[1]![1]!.headers);
  });

  it("does not retry a read cancelled during recovery", async () => {
    const controller = new AbortController();
    fetchMock.mockImplementationOnce(async () => {
      controller.abort();
      throw new TypeError("Failed to fetch");
    });
    await expect(apiCall({ path: "/api/v1/tasks", schema: unknownSchema, signal: controller.signal }))
      .rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
