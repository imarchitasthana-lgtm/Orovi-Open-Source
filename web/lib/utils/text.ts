/**
 * Orovi — text helpers.
 *
 * Pure, dependency-free utilities for content analysis.
 */

/** Count words using whitespace boundaries. */
export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** Estimate reading time in minutes from a word count. */
export function readingTimeMinutes(wordCount: number, wordsPerMinute = 200): number {
  if (wordCount === 0) return 0;
  return Math.max(1, Math.round(wordCount / wordsPerMinute));
}
