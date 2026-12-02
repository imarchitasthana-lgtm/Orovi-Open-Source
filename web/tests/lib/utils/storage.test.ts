import { describe, expect, it, beforeEach, vi } from "vitest";
import { readStored, writeStored } from "@/lib/utils/storage";

describe("storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("reads an empty array when the key is absent", () => {
    expect(readStored<unknown>("orovi:test")).toEqual([]);
  });

  it("round-trips an array of objects", () => {
    const items = [
      { id: "1", title: "One" },
      { id: "2", title: "Two" },
    ];
    writeStored("orovi:test", items);
    expect(readStored<{ id: string; title: string }>("orovi:test")).toEqual(items);
  });

  it("returns an empty array when localStorage contains invalid JSON", () => {
    window.localStorage.setItem("orovi:test", "not-json");
    expect(readStored<unknown>("orovi:test")).toEqual([]);
  });

  it("returns an empty array when localStorage contains a non-array", () => {
    window.localStorage.setItem("orovi:test", JSON.stringify({ id: "1" }));
    expect(readStored<unknown>("orovi:test")).toEqual([]);
  });

  it("does not throw in an environment where localStorage is unavailable", () => {
    const original = window.localStorage;
    vi.stubGlobal("localStorage", undefined);
    expect(() => readStored("orovi:test")).not.toThrow();
    expect(() => writeStored("orovi:test", [])).not.toThrow();
    vi.stubGlobal("localStorage", original);
  });
});
