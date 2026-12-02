import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils/cn";

describe("cn", () => {
  it("returns an empty string when no inputs are passed", () => {
    expect(cn()).toBe("");
  });

  it("joins truthy strings with a single space", () => {
    expect(cn("a", "b", "c")).toBe("a b c");
  });

  it("drops falsy values", () => {
    expect(cn("a", undefined, false, null, "", "b")).toBe("a b");
  });

  it("accepts object inputs from clsx", () => {
    expect(cn("base", { "is-active": true, "is-disabled": false })).toBe("base is-active");
  });

  it("resolves conflicting Tailwind utilities to the last one", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
    expect(cn("bg-red-500", "bg-blue-600")).toBe("bg-blue-600");
  });

  it("supports arrays and nested arrays", () => {
    expect(cn(["a", "b"], ["c", ["d"]])).toBe("a b c d");
  });
});
