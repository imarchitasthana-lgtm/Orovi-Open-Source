import { describe, expect, it } from "vitest";

import {
  statisticsOverviewSchema,
  timeRangeSchema,
  trendDirectionSchema,
} from "@/lib/api/statistics";

describe("statistics schemas", () => {
  describe("timeRangeSchema", () => {
    it("accepts valid time ranges", () => {
      expect(timeRangeSchema.parse("today")).toBe("today");
      expect(timeRangeSchema.parse("week")).toBe("week");
      expect(timeRangeSchema.parse("month")).toBe("month");
      expect(timeRangeSchema.parse("year")).toBe("year");
      expect(timeRangeSchema.parse("all")).toBe("all");
    });

    it("rejects invalid time ranges", () => {
      expect(() => timeRangeSchema.parse("yesterday")).toThrow();
    });
  });

  describe("trendDirectionSchema", () => {
    it("accepts valid trend directions", () => {
      expect(trendDirectionSchema.parse("up")).toBe("up");
      expect(trendDirectionSchema.parse("down")).toBe("down");
      expect(trendDirectionSchema.parse("neutral")).toBe("neutral");
    });

    it("rejects invalid trend directions", () => {
      expect(() => trendDirectionSchema.parse("sideways")).toThrow();
    });
  });

  describe("statisticsOverviewSchema", () => {
    const validOverview = {
      tasks: {
        total: 10,
        completed: 7,
        pending: 2,
        in_progress: 1,
        overdue: 0,
        completion_rate: 70,
        trend: "up",
      },
      journal: {
        entries_count: 5,
        current_streak: 3,
        total_words: 1200,
        words_per_entry_average: 240,
      },
      reading: {
        books_finished: 2,
        books_in_progress: 1,
        pages_read: 145,
        books_total: 3,
      },
      ai: {
        total_conversations: 8,
      },
      productivity: {
        score: 65,
        trend: "up",
        summary: "Steady progress.",
      },
      generated_at: new Date().toISOString(),
    };

    it("accepts a valid overview", () => {
      const result = statisticsOverviewSchema.parse(validOverview);
      expect(result.tasks.completion_rate).toBe(70);
      expect(result.journal.current_streak).toBe(3);
    });

    it("rejects missing required fields", () => {
      const invalid = { ...validOverview, tasks: { ...validOverview.tasks, total: undefined } };
      expect(() => statisticsOverviewSchema.parse(invalid)).toThrow();
    });

    it("rejects invalid trend values", () => {
      const invalid = {
        ...validOverview,
        productivity: { ...validOverview.productivity, trend: "sideways" },
      };
      expect(() => statisticsOverviewSchema.parse(invalid)).toThrow();
    });
  });
});
