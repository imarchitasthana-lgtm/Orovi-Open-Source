import { describe, expect, it } from "vitest";
import { listBooks, getBook, createBook } from "@/lib/api/reading";
import { listRoutines, getRoutine, createRoutine } from "@/lib/api/habits";
import { getBookContent } from "@/lib/api/reading-content";

describe("no invented account data", () => {
  it("never supplies seeded books or routines for a new user", async () => {
    expect(await listBooks()).toEqual([]);
    expect(await listRoutines()).toEqual([]);
    expect(await getBook("550e8400-e29b-41d4-a716-446655440000")).toBeNull();
    expect(await getRoutine("550e8400-e29b-41d4-a716-446655440001")).toBeNull();
  });
  it("never fabricates book chapters", async () => {
    expect((await getBookContent({ id: "user-book", title: "My book" })).chapters).toEqual([]);
  });
  it("never claims records were saved when persistence is unavailable", async () => {
    await expect(createBook({ title: "My book", author: "Me" })).rejects.toThrow("not available");
    await expect(
      createRoutine({
        title: "My routine",
        schedule: { target_per_week: 3, energy_level: "any", min_duration_minutes: 2 },
      }),
    ).rejects.toThrow("not yet wired");
  });
});
