const FILLER_DICTIONARY: Record<"en" | "ja", string[]> = {
  en: ["um", "uh", "like", "you know"],
  ja: ["えー", "あの", "その", "なんか"]
};

export type WordTiming = {
  word: string;
  startMs: number;
  endMs: number;
  confidence?: number;
};

export type SpeechFeaturesInput = {
  transcript: string;
  words: WordTiming[];
  locale: "en" | "ja";
  durationMs: number;
};

export type SpeechFeatures = {
  durationMs: number;
  totalWords: number;
  wordsPerMinute: number;
  fillerWords: {
    count: number;
    perMinute: number;
    items: WordTiming[];
  };
  pauseRatio: number;
  sentenceLengthVariance: number;
  totalSentences: number;
};

function normalizeWord(word: string, locale: "en" | "ja"): string {
  if (locale === "en") {
    return word.toLowerCase().replace(/[^a-z\s]/g, "").trim();
  }
  return word.trim();
}

function splitSentences(transcript: string, locale: "en" | "ja"): string[] {
  if (!transcript.trim()) {
    return [];
  }
  if (locale === "ja") {
    return transcript
      .split(/。|！|？/g)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return transcript
    .split(/[.!?]/g)
    .map((s) => s.trim())
    .filter(Boolean);
}

function computeSentenceLengthVariance(sentences: string[]): number {
  if (!sentences.length) {
    return 0;
  }
  const lengths = sentences.map((s) => s.split(/\s+/).filter(Boolean).length);
  const mean = lengths.reduce((acc, len) => acc + len, 0) / lengths.length;
  const variance =
    lengths.reduce((acc, len) => acc + Math.pow(len - mean, 2), 0) / Math.max(lengths.length, 1);
  return Number.isFinite(variance) ? variance : 0;
}

export const metrics = {
  computeSpeechFeatures({ transcript, words, locale, durationMs }: SpeechFeaturesInput): SpeechFeatures {
    const totalMs = Math.max(durationMs, 1);
    const totalWords = words.length || transcript.trim().split(/\s+/).filter(Boolean).length;
    const minutes = totalMs / 60000;
    const wordsPerMinute = minutes ? totalWords / minutes : 0;

    const fillerDictionary = new Set(FILLER_DICTIONARY[locale].map((word) => word.toLowerCase()));
    const fillerItems: WordTiming[] = [];

    for (const word of words) {
      const normalized = normalizeWord(word.word, locale);
      if (!normalized) {
        continue;
      }
      if (locale === "ja") {
        if (fillerDictionary.has(normalized)) {
          fillerItems.push(word);
        }
      } else if (fillerDictionary.has(normalized)) {
        fillerItems.push(word);
      }
    }

    const fillerCount = fillerItems.length;
    const fillersPerMinute = minutes ? fillerCount / minutes : fillerCount;

    let silenceMs = 0;
    for (let i = 0; i < words.length - 1; i += 1) {
      const current = words[i];
      const next = words[i + 1];
      const gap = next.startMs - current.endMs;
      if (gap >= 300) {
        silenceMs += gap;
      }
    }

    const pauseRatio = totalMs ? silenceMs / totalMs : 0;

    const sentences = splitSentences(transcript, locale);
    const sentenceLengthVariance = computeSentenceLengthVariance(sentences);

    return {
      durationMs: totalMs,
      totalWords,
      wordsPerMinute: Number(wordsPerMinute.toFixed(2)),
      fillerWords: {
        count: fillerCount,
        perMinute: Number(fillersPerMinute.toFixed(2)),
        items: fillerItems
      },
      pauseRatio: Number(pauseRatio.toFixed(2)),
      sentenceLengthVariance: Number(sentenceLengthVariance.toFixed(2)),
      totalSentences: sentences.length
    };
  }
};
