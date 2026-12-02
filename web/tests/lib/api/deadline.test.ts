import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchRaw, fetchStream } from "@/lib/api/client";

describe("JSON request deadlines", () => {
  const fetchMock = vi.fn();
  beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal("fetch", fetchMock); fetchMock.mockReset(); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  const options = { path: "/api/v1/tasks", authHeaderProvider: () => ({}) };
  it.each(["GET", "POST"] as const)("bounds a stalled %s body without replay", async (method) => {
    let signal: AbortSignal | undefined;
    fetchMock.mockImplementation((_url, init) => {
      signal = init.signal;
      return Promise.resolve({ status: 200, ok: true, headers: new Headers({ "Content-Type": "application/json" }), json: () => new Promise(() => {}) });
    });
    const request = fetchRaw({ ...options, method, timeoutMs: 30 });
    const assertion = expect(request).rejects.toMatchObject({ name: "TimeoutError" });
    await vi.advanceTimersByTimeAsync(30); await assertion;
    expect(signal?.aborted).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("preserves caller cancellation during recovery and clears its delay", async () => {
    const caller = new AbortController();
    fetchMock.mockRejectedValue(new TypeError("network"));
    const request = fetchRaw({ ...options, signal: caller.signal });
    const reason = new DOMException("User cancelled", "AbortError");
    const assertion = expect(request).rejects.toBe(reason);
    await vi.advanceTimersByTimeAsync(1); caller.abort(reason); await assertion;
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("cleans up caller listener and deadline after success", async () => {
    const caller = new AbortController();
    const remove = vi.spyOn(caller.signal, "removeEventListener");
    fetchMock.mockResolvedValue(new Response("{}", { headers: { "Content-Type": "application/json" } }));
    await expect(fetchRaw({ ...options, signal: caller.signal })).resolves.toEqual({});
    expect(remove).toHaveBeenCalledWith("abort", expect.any(Function));
    expect(vi.getTimerCount()).toBe(0);
  });
  it("shares one deadline across recovery and the retried body", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    fetchMock.mockRejectedValueOnce(new TypeError("network"))
      .mockResolvedValueOnce({ status: 200, ok: true, headers: new Headers({ "Content-Type": "application/json" }), json: () => new Promise(() => {}) });
    const request = fetchRaw({ ...options, timeoutMs: 300 });
    const assertion = expect(request).rejects.toMatchObject({ name: "TimeoutError" });
    await vi.advanceTimersByTimeAsync(300); await assertion;
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("does not fetch for an already cancelled caller", async () => {
    const caller = new AbortController(); const reason = new Error("cancelled"); caller.abort(reason);
    await expect(fetchRaw({ ...options, signal: caller.signal })).rejects.toBe(reason);
    expect(fetchMock).not.toHaveBeenCalled(); expect(vi.getTimerCount()).toBe(0);
  });
  it("leaves streaming response consumption to its caller", async () => {
    const response = new Response("stream"); fetchMock.mockResolvedValue(response);
    await expect(fetchStream(options)).resolves.toBe(response);
    expect(vi.getTimerCount()).toBe(0);
  });
});
