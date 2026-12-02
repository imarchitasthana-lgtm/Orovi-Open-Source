import { describe, expect, it } from "vitest";

import {
  comparisonLabel,
  deriveInsights,
  derivePeriodComparison,
  deriveRollingAverage,
  deriveTrendPoints,
  formatChangePercent,
  generateSummary,
  rangeToDays,
  rangeToLimit,
} from "@/lib/utils/statistics";
import type { StatisticsOverview } from "@/lib/api/statistics";

describe("statistics utilities", () => {
  describe("rangeToLimit", () => {
    it("returns sensible limits for each range", () => {
      expect(rangeToLimit("today")).toBe(1);
      expect(rangeToLimit("week")).toBe(7);
      expect(rangeToLimit("month")).toBe(30);
      expect(rangeToLimit("year")).toBe(365);
      expect(rangeToLimit("all")).toBe(365);
    });
  });

  describe("rangeToDays", () => {
    it("returns sensible day counts for each range", () => {
      expect(rangeToDays("today")).toBe(1);
      expect(rangeToDays("week")).toBe(7);
      expect(rangeToDays("month")).toBe(30);
      expect(rangeToDays("year")).toBe(365);
      expect(rangeToDays("all")).toBe(365);
    });
  });

  describe("generateSummary", () => {
    it("celebrates high scores with a streak", () => {
      expect(generateSummary(85, 5, 10, 2)).toBe("Strong momentum. Keep your streak alive.");
    });

    it("encourages steady progress at moderate scores", () => {
      expect(generateSummary(65, 2, 3, 1)).toBe("Steady progress. Small habits are compounding.");
    });

    it("nudges users with no activity", () => {
      expect(generateSummary(10, 0, 0, 0)).toBe("Start with one small task or a journal entry.");
    });

    it("offers a gentle fallback for low scores with some activity", () => {
      expect(generateSummary(25, 0, 1, 0)).toBe("A quiet period. Focus on one priority today.");
    });
  });

  describe("formatChangePercent", () => {
    it("formats positive and negative changes", () => {
      expect(formatChangePercent(12)).toBe("+12%");
      expect(formatChangePercent(-5)).toBe("-5%");
    });
  });

  describe("derivePeriodComparison", () => {
    it("calculates change and direction", () => {
      const result = derivePeriodComparison(120, 100);
      expect(result.current).toBe(120);
      expect(result.previous).toBe(100);
      expect(result.change_percent).toBe(20);
      expect(result.direction).toBe("up");
    });

    it("returns neutral when values are close", () => {
      const result = derivePeriodComparison(102, 100);
      expect(result.direction).toBe("neutral");
    });
  });

  describe("deriveTrendPoints", () => {
    it("generates the requested number of points", () => {
      const points = deriveTrendPoints(10, 0, 7);
      expect(points).toHaveLength(7);
      expect(points[points.length - 1]?.value).toBeGreaterThanOrEqual(0);
    });

    it("starts near the previous value and ends near the current value", () => {
      const points = deriveTrendPoints(10, 0, 7);
      expect(points[0]?.value).toBeLessThanOrEqual((points[points.length - 1]?.value ?? 0) + 2);
    });
  });

  describe("deriveRollingAverage", () => {
    it("computes a simple rolling average", () => {
      const points = [
        { date: "2026-07-01", value: 10 },
        { date: "2026-07-02", value: 20 },
        { date: "2026-07-03", value: 30 },
      ];
      const result = deriveRollingAverage(points, 2);
      expect(result).toHaveLength(3);
      expect(result[2]?.value).toBe(25);
    });
  });

  describe("deriveInsights", () => {
    const overview: StatisticsOverview = {
      tasks: {
        total: 10,
        completed: 7,
        pending: 2,
        in_progress: 1,
        overdue: 3,
        completion_rate: 70,
        trend: "up",
      },
      journal: {
        entries_count: 5,
        current_streak: 4,
        total_words: 1000,
        words_per_entry_average: 200,
      },
      reading: {
        books_finished: 2,
        books_in_progress: 1,
        pages_read: 145,
        books_total: 3,
      },
      ai: {
        total_conversations: 12,
      },
      productivity: {
        score: 65,
        trend: "up",
        summary: "Steady progress.",
      },
      generated_at: new Date().toISOString(),
    };

    it("returns insights for overdue tasks and streaks", () => {
      const insights = deriveInsights(overview, "month");
      const messages = insights.map((i) => i.message);
      expect(messages.some((m) => m.includes("overdue"))).toBe(true);
      expect(messages.some((m) => m.includes("streak"))).toBe(true);
    });
  });

  describe("comparisonLabel", () => {
    it("returns a readable previous-period label", () => {
      expect(comparisonLabel("today")).toBe("Yesterday");
      expect(comparisonLabel("week")).toBe("Last week");
    });
  });
});
