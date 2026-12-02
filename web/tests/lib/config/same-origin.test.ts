import { describe, expect, it } from "vitest";
import { resolveBrowserBaseUrl } from "@/config/env";

describe("hosted API base", () => {
  it("resolves the service route against the current browser origin", () => {
    expect(new URL("/api/v1/auth/me", resolveBrowserBaseUrl("/")).origin).toBe(window.location.origin);
  });
  it("keeps an explicitly configured external backend origin", () => {
    expect(resolveBrowserBaseUrl("https://api.example.com")).toBe("https://api.example.com");
  });
});
