import { describe, expect, it } from "vitest";
import { betaSource, BETA_SOURCES } from "@/lib/marketing/beta-source";

describe("anonymous beta campaign sources", () => {
  it.each(BETA_SOURCES)("recognizes the bounded %s campaign label", (source) => {
    expect(betaSource(`?utm_source=${source.toUpperCase()}`, "")).toBe(source);
  });
  it("uses a real referring domain when a recognized campaign is absent", () => {
    expect(betaSource("", "https://old.reddit.com/r/ProductivityApps")).toBe("reddit");
  });
  it("never returns arbitrary campaign values or lookalike domains", () => {
    expect(betaSource("?utm_source=private@example.com", "https://instagram.com.evil.test")).toBe(
      "other",
    );
    expect(betaSource("", "https://fakeinstagram.com")).toBe("other");
    expect(betaSource("", "invalid url")).toBe("other");
  });
  it("prefers an explicit recognized campaign over a referrer", () => {
    expect(betaSource("?utm_source=producthunt", "https://instagram.com")).toBe("producthunt");
  });
});
