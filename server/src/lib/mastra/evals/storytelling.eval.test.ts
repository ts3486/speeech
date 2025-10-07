import { describe, expect, it } from "vitest";

import { metrics } from "../../metrics";
import { scoreWithRubric } from "../agents/scoringAgent";
import { storytellingGoldens } from "./storytelling.eval";

const storytellingRubric = {
  id: "storytelling_v1",
  name: "Storytelling",
  version: "1.0.0",
  weights: {
    hook: 0.2,
    narrative_arc: 0.2,
    vivid_detail: 0.2,
    pacing: 0.2,
    ending_callback: 0.2
  },
  descriptors: {
    hook: "Opens with a curiosity-triggering hook.",
    narrative_arc: "Setup-conflict-resolution arc.",
    vivid_detail: "Specific imagery and concrete details.",
    pacing: "Cadence, pauses, and momentum.",
    ending_callback: "Memorable close tying back to the hook."
  }
};

function fabricateWords(transcript: string) {
  const tokens = transcript.split(/\s+/).filter(Boolean);
  return tokens.map((word, index) => ({
    word,
    startMs: index * 520,
    endMs: index * 520 + 420
  }));
}

describe("storytelling eval", () => {
  it.each(storytellingGoldens)("scores sample %# within expected range", async (sample) => {
    const words = fabricateWords(sample.transcript);
    const features = metrics.computeSpeechFeatures({
      transcript: sample.transcript,
      words,
      locale: "en",
      durationMs: words.length ? words[words.length - 1].endMs + 400 : 60000
    });

    const result = await scoreWithRubric({
      rubric: storytellingRubric,
      transcript: sample.transcript,
      locale: "en",
      features,
      azure: {
        pronunciationAccuracy: 88,
        fluency: 82,
        prosody: 80
      }
    });

    expect(result.finalScore).toBeGreaterThanOrEqual(sample.expectedScoreRange[0]);
    expect(result.finalScore).toBeLessThanOrEqual(sample.expectedScoreRange[1]);
    expect(result.suggestions).toHaveLength(3);
  });
});
