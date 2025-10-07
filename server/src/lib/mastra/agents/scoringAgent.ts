import type { SpeechFeatures } from "../../metrics";
import { invokeScoringModel, type ScoringResponse } from "../../openai";

type RubricDescriptor = Record<string, string>;
type RubricWeights = Record<string, number>;

export type ScoringAgentInput = {
  rubric: {
    id: string;
    name: string;
    version: string;
    weights: RubricWeights;
    descriptors: RubricDescriptor;
  };
  transcript: string;
  locale: "en" | "ja";
  features: SpeechFeatures;
  azure: {
    pronunciationAccuracy: number;
    fluency: number;
    prosody: number;
  };
};

function buildPrompt(input: ScoringAgentInput) {
  const { rubric, transcript, locale, features, azure } = input;
  const system = "Expert speaking coach and evaluator. Be concise, constructive, and specific.";
  const user = [
    "Context:",
    `- Rubric: ${rubric.name} v${rubric.version} (weights: ${JSON.stringify(rubric.weights)})`,
    `- Descriptors: ${JSON.stringify(rubric.descriptors)}`,
    `- Transcript (${locale}): """${transcript}"""`,
    "- Features:",
    `  - WordsPerMinute: ${features.wordsPerMinute}`,
    `  - FillerWordsPerMin: ${features.fillerWords.perMinute}`,
    `  - PauseRatio: ${features.pauseRatio}`,
    `  - SentenceLengthVariance: ${features.sentenceLengthVariance}`,
    "- Azure Metrics:",
    `  - PronunciationAccuracy: ${azure.pronunciationAccuracy}`,
    `  - Fluency: ${azure.fluency}`,
    `  - Prosody: ${azure.prosody}`,
    "",
    "Task:",
    "1) Score each rubric key 0–100 with one-sentence justification.",
    "2) Compute weighted final score (0–100).",
    "3) Provide exactly three actionable suggestions (imperative).",
    "4) Keep under 220 words.",
    "",
    "Output JSON:",
    "{",
    '  "subscores": { "<rubric_key": { "score": number, "why": string }, ... },',
    '  "finalScore": number,',
    '  "suggestions": [string, string, string]',
    "}"
  ].join("\n");

  return { system, user };
}

export async function scoreWithRubric(input: ScoringAgentInput): Promise<ScoringResponse> {
  const prompt = buildPrompt(input);
  return invokeScoringModel(prompt);
}
