export type Topic = {
  id: string;
  text: string;
  difficulty: string;
  locale: "en" | "ja";
};

export type Category = {
  id: string;
  name: string;
  topics: Topic[];
};

export type Rubric = {
  id: string;
  name: string;
  version: string;
  json: {
    weights: Record<string, number>;
    descriptors: Record<string, string>;
  };
};

export type SessionCreatePayload = {
  userId?: string;
  categoryId: string;
  rubricId: string;
  locale: "en" | "ja";
  timeLimitSec: number;
};

export type SessionSummary = {
  id: string;
  startedAt: string;
  endedAt: string | null;
  category: string;
  rubric: string;
  rubricVersion: string;
  finalScore: number | null;
};

export type SessionCreateResponse = {
  id: string;
  userId: string;
  categoryId: string;
  rubricId: string;
  rubricVersion: string;
  locale: "en" | "ja";
  timeLimitSec: number;
  modelVersionHash: string;
  topic: { id: string; text: string; locale: string } | null;
};

export type TranscriptFeature = {
  text: string;
  wordsPerMinute: number;
  fillerWords: {
    count: number;
    perMinute: number;
    items: Array<{ word: string; startMs: number; endMs: number }>;
  };
  pauseRatio: number;
  durationMs: number;
  sentenceVariance: number;
  totalWords: number;
  totalSentences: number;
};

export type AzureMetrics = {
  accuracy: number;
  fluency: number;
  prosody: number;
  raw: unknown;
};

export type ScoreDetail = {
  finalScore: number;
  subscores: Record<string, { score: number; why: string }>;
  rubricId: string;
  rubricVersion: string;
};

export type Recording = {
  id: string;
  audioUrl: string;
  mime: string;
  durationMs: number | null;
};

export type SessionDetail = {
  id: string;
  startedAt: string;
  endedAt: string | null;
  durationMs: number | null;
  mastraRunId: string | null;
  modelVersionHash: string;
  category: string | null;
  rubric: { id: string; name: string; version: string } | null;
  topic: { id: string; text: string; locale: string } | null;
  transcript: TranscriptFeature | null;
  azureMetrics: AzureMetrics | null;
  score: ScoreDetail | null;
  recordings: Recording[];
};

export type RealtimeToken = {
  token: string;
  expiresAt: string;
  iceServers: Array<{ urls: string; username?: string; credential?: string }>;
};
