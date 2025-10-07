import { describe, expect, it } from "vitest";

import { metrics } from "../../metrics";
import { scoreWithRubric } from "../agents/scoringAgent";
import { logicalPresentationGoldens } from "./logicalPresentation.eval";

type Locale = "en" | "ja";

type Rubric = {
  id: string;
  name: string;
  version: string;
  weights: Record<string, number>;
  descriptors: Record<string, string>;
};

const logicalRubric: Rubric = {
  id: "logical_presentation_v1",
  name: "Logical Presentation",
  version: "1.0.0",
  weights: {
    thesis_clarity: 0.25,
    evidence_structure: 0.25,
    signposting: 0.2,
    counterpoints: 0.15,
    summary_cta: 0.15
  },
  descriptors: {
    thesis_clarity: "Clear, concise thesis stated early; scope/purpose.",
    evidence_structure: "Claims with examples/data; coherent flow.",
    signposting: "Transitions, road-mapping, verbal cues.",
    counterpoints: "Acknowledges and addresses alternatives/risks.",
    summary_cta: "Concise wrap-up with takeaway or CTA."
  }
};

function fabricateWords(transcript: string) {
  const tokens = transcript.split(/\s+/).filter(Boolean);
  return tokens.map((word, index) => ({
    word,
    startMs: index * 500,
    endMs: index * 500 + 400
  }));
}

describe("logical presentation eval", () => {
  it.each(logicalPresentationGoldens)("scores sample %# within expected range", async (sample) => {
    const words = fabricateWords(sample.transcript);
    const features = metrics.computeSpeechFeatures({
      transcript: sample.transcript,
      words,
      locale: "en",
      durationMs: words.length ? words[words.length - 1].endMs + 400 : 60000
    });

    const result = await scoreWithRubric({
      rubric: logicalRubric,
      transcript: sample.transcript,
      locale: "en",
      features,
      azure: {
        pronunciationAccuracy: 85,
        fluency: 80,
        prosody: 78
      }
    });

    expect(result.finalScore).toBeGreaterThanOrEqual(sample.expectedScoreRange[0]);
    expect(result.finalScore).toBeLessThanOrEqual(sample.expectedScoreRange[1]);
    expect(result.suggestions).toHaveLength(3);
  });
});
