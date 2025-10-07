import { describe, expect, it } from "vitest";

import { metrics, type WordTiming } from "./metrics";

describe("metrics.computeSpeechFeatures", () => {
  it("calculates filler counts and wpm", () => {
    const words: WordTiming[] = [
      { word: "Hello", startMs: 0, endMs: 400 },
      { word: "um", startMs: 450, endMs: 600 },
      { word: "world", startMs: 900, endMs: 1300 }
    ];

    const result = metrics.computeSpeechFeatures({
      transcript: "Hello um world",
      words,
      locale: "en",
      durationMs: 2000
    });

    expect(result.totalWords).toBe(3);
    expect(result.fillerWords.count).toBe(1);
    expect(result.wordsPerMinute).toBeGreaterThan(80);
    expect(result.pauseRatio).toBeGreaterThan(0);
  });

  it("handles japanese fillers", () => {
    const words: WordTiming[] = [
      { word: "こんにちは", startMs: 0, endMs: 400 },
      { word: "えー", startMs: 500, endMs: 700 }
    ];

    const result = metrics.computeSpeechFeatures({
      transcript: "こんにちは えー",
      words,
      locale: "ja",
      durationMs: 1500
    });

    expect(result.fillerWords.count).toBe(1);
    expect(result.totalWords).toBe(2);
  });
});
