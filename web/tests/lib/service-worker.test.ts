import { readFileSync } from "node:fs";
import vm from "node:vm";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

const source = readFileSync(resolve(process.cwd(), "public/sw.js"), "utf8");

function worker(fetcher: () => Promise<Response>) {
  const listeners = new Map<string, (event: unknown) => void>();
  const offline = new Response("Offline page", { status: 200 });
  const caches = { match: vi.fn().mockResolvedValue(offline) };
  vm.runInNewContext(source, {
    self: {
      addEventListener: (name: string, handler: (event: unknown) => void) =>
        listeners.set(name, handler),
    },
    fetch: fetcher,
    caches,
    URL,
    Response,
  });
  async function navigate() {
    let response!: Promise<Response>;
    listeners.get("fetch")!({
      request: {
        url: "https://orovi.example/dashboard",
        method: "GET",
        mode: "navigate",
        headers: new Headers(),
      },
      respondWith: (value: Promise<Response>) => {
        response = value;
      },
    });
    return response;
  }
  return { navigate, caches, offline };
}

describe("service worker navigation", () => {
  it.each([404, 500, 503])(
    "preserves an online HTTP %i instead of reporting offline",
    async (status) => {
      const online = new Response("Real server response", { status });
      const { navigate, caches } = worker(async () => online);
      expect(await navigate()).toBe(online);
      expect(caches.match).not.toHaveBeenCalled();
    },
  );
  it("shows the offline page only when the network request fails", async () => {
    const { navigate, offline } = worker(async () => {
      throw new TypeError("Network unavailable");
    });
    expect(await navigate()).toBe(offline);
  });
});
