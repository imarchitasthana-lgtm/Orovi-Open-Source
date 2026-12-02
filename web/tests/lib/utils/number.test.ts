import { describe, expect, it } from "vitest";

import { clamp, formatBytes, ordinal } from "@/lib/utils/number";

describe("number helpers", () => {
  describe("ordinal", () => {
    it("formats 1, 2, 3 with st/nd/rd and the rest with th", () => {
      expect(ordinal(1)).toBe("1st");
      expect(ordinal(2)).toBe("2nd");
      expect(ordinal(3)).toBe("3rd");
      expect(ordinal(4)).toBe("4th");
      expect(ordinal(11)).toBe("11th");
      expect(ordinal(12)).toBe("12th");
      expect(ordinal(13)).toBe("13th");
      expect(ordinal(21)).toBe("21st");
      expect(ordinal(22)).toBe("22nd");
      expect(ordinal(101)).toBe("101st");
    });
  });

  describe("clamp", () => {
    it("clamps below the minimum and above the maximum", () => {
      expect(clamp(5, 0, 10)).toBe(5);
      expect(clamp(-1, 0, 10)).toBe(0);
      expect(clamp(99, 0, 10)).toBe(10);
    });
  });

  describe("formatBytes", () => {
    it("returns the em-dash placeholder for null", () => {
      expect(formatBytes(null)).toBe("—");
    });

    it("returns a literal 0 B for zero", () => {
      expect(formatBytes(0)).toBe("0 B");
    });

    it("formats byte counts up to TB", () => {
      expect(formatBytes(512)).toBe("512 B");
      expect(formatBytes(1024)).toBe("1 KB");
      expect(formatBytes(1024 * 1024)).toBe("1 MB");
      expect(formatBytes(1024 * 1024 * 1024)).toBe("1 GB");
      expect(formatBytes(1024 ** 4)).toBe("1 TB");
    });

    it("clamps at TB (does not render 'undefined') when bytes exceed TB capacity", () => {
      // 1 PB worth of bytes — the function has no PB unit so it must clamp.
      const bytes = 1024 ** 5;
      const result = formatBytes(bytes);
      expect(result).toContain("TB");
      expect(result).not.toContain("undefined");
      expect(result).not.toBe("NaN TB");
      // Spot-check that the value is meaningful (no NaN, no undefined).
      expect(result).toMatch(/^\d+(?:\.\d+)? TB$/);
    });

    it("clamps at TB for extreme values like the size of a multi-petabyte dataset", () => {
      const bytes = 1024 ** 7; // 1 EB worth of bytes
      const result = formatBytes(bytes);
      expect(result).not.toContain("undefined");
      expect(result).toMatch(/^\d+(?:\.\d+)? TB$/);
    });
  });
});
