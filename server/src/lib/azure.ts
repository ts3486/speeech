import type { WordTiming } from "./metrics";

type AssessPronunciationInput = {
  sessionId: string;
  blobUrl: string;
  locale: "en" | "ja";
};

type AzureAssessment = {
  transcript: string;
  metrics: {
    pronunciationAccuracy: number;
    fluency: number;
    prosody: number;
  };
  words: WordTiming[];
  durationMs: number;
  raw: unknown;
};

const LOCALE_MAP: Record<"en" | "ja", string> = {
  en: "en-US",
  ja: "ja-JP"
};

function ticksToMs(ticks: number): number {
  // Azure returns 100-nanosecond units
  return Math.round(ticks / 10000);
}

async function fetchAudio(bufferUrl: string): Promise<ArrayBuffer> {
  const response = await fetch(bufferUrl);
  if (!response.ok) {
    throw new Error(`Failed to download audio blob: ${response.status}`);
  }
  return response.arrayBuffer();
}

async function requestAzureAssessment(
  { blobUrl, locale }: AssessPronunciationInput,
  speechKey: string,
  region: string
): Promise<AzureAssessment> {
  const audio = await fetchAudio(blobUrl);
  const language = LOCALE_MAP[locale];

  const pronunciationConfig = Buffer.from(
    JSON.stringify({
      ReferenceText: "",
      GradingSystem: "HundredMark",
      Dimension: "Comprehensive",
      EnableMiscue: "false"
    })
  ).toString("base64");

  const response = await fetch(
    `https://${region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${language}&format=detailed`,
    {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": speechKey,
        "Content-Type": "audio/webm; codecs=opus",
        Accept: "application/json;text/xml",
        "Pronunciation-Assessment": pronunciationConfig
      },
      body: audio
    }
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Azure Speech request failed: ${response.status} ${text}`);
  }

  const data = (await response.json()) as any;

  const nBest = data.NBest?.[0];
  const transcript = nBest?.Display ?? data.DisplayText ?? "";

  const assessment = nBest?.PronunciationAssessment ?? {
    AccuracyScore: 0,
    FluencyScore: 0,
    ProsodyScore: 0
  };

  const words: WordTiming[] = Array.isArray(nBest?.Words)
    ? nBest.Words.map((word: any) => ({
        word: word.Word ?? word.Display ?? "",
        startMs: ticksToMs(word.Offset ?? 0),
        endMs: ticksToMs((word.Offset ?? 0) + (word.Duration ?? 0)),
        confidence: typeof word.Confidence === "number" ? word.Confidence : undefined
      }))
    : [];

  const durationMs =
    typeof data.Duration === "number"
      ? ticksToMs(data.Duration)
      : words.length
      ? words[words.length - 1].endMs
      : 0;

  return {
    transcript,
    metrics: {
      pronunciationAccuracy: assessment.AccuracyScore ?? 0,
      fluency: assessment.FluencyScore ?? 0,
      prosody: assessment.ProsodyScore ?? 0
    },
    words,
    durationMs,
    raw: data
  };
}

function mockAssessment({ locale }: AssessPronunciationInput): AzureAssessment {
  const sampleTranscript =
    locale === "ja"
      ? "今日はプロジェクトについてお話しします。まず結論からお伝えすると、順調に進んでいます。"
      : "Today I will talk about our project progress. To start with the takeaway, things are on track.";
  const sampleWords: WordTiming[] = sampleTranscript
    .split(/\s+/)
    .filter(Boolean)
    .map((word, index) => ({
      word,
      startMs: index * 600,
      endMs: index * 600 + 400
    }));

  return {
    transcript: sampleTranscript,
    metrics: {
      pronunciationAccuracy: 82,
      fluency: 78,
      prosody: 75
    },
    words: sampleWords,
    durationMs: sampleWords.length ? sampleWords[sampleWords.length - 1].endMs + 500 : 5000,
    raw: { mock: true }
  };
}

export const azureSpeech = {
  assessPronunciation: async (input: AssessPronunciationInput): Promise<AzureAssessment> => {
    if (process.env.USE_MOCK_AZURE === "true") {
      return mockAssessment(input);
    }

    const speechKey = process.env.AZURE_SPEECH_KEY;
    const region = process.env.AZURE_SPEECH_REGION;
    if (!speechKey || !region) {
      throw new Error("Azure Speech credentials are not configured");
    }

    return requestAzureAssessment(input, speechKey, region);
  }
};

export type AzureSpeechAssessment = AzureAssessment;
