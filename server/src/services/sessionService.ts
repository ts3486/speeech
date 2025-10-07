import { prisma } from "../lib/prisma";

type CreateSessionInput = {
  userId?: string;
  categoryId: string;
  rubricId: string;
  locale: "en" | "ja";
  timeLimitSec: number;
};

export const sessionService = {
  async createSession({ userId, categoryId, rubricId, locale, timeLimitSec }: CreateSessionInput) {
    const rubric = await prisma.rubric.findFirst({
      where: { id: rubricId },
      orderBy: { version: "desc" }
    });

    if (!rubric) {
      throw new Error(`Rubric ${rubricId} not found`);
    }

    let resolvedUserId = userId;
    if (resolvedUserId) {
      const existing = await prisma.user.findUnique({ where: { id: resolvedUserId } });
      if (!existing) {
        resolvedUserId = undefined;
      }
    }

    if (!resolvedUserId) {
      const user = await prisma.user.create({
        data: {
          locale
        }
      });
      resolvedUserId = user.id;
    }

    const topics = await prisma.topic.findMany({
      where: { categoryId, locale }
    });

    const selectedTopic = topics.length ? topics[Math.floor(Math.random() * topics.length)] : null;

    const session = await prisma.session.create({
      data: {
        userId: resolvedUserId,
        categoryId,
        rubricId: rubric.id,
        rubricVersion: rubric.version,
        locale,
        timeLimitSec,
        topicId: selectedTopic?.id ?? null,
        modelVersionHash: process.env.MODEL_VERSION_HASH ?? "unknown"
      },
      include: {
        topic: true,
        rubric: true,
        category: true
      }
    });

    return {
      id: session.id,
      userId: session.userId,
      categoryId: session.categoryId,
      rubricId: session.rubricId,
      rubricVersion: session.rubricVersion,
      locale: session.locale,
      timeLimitSec: session.timeLimitSec,
      modelVersionHash: session.modelVersionHash,
      topic: session.topic ? { id: session.topic.id, text: session.topic.text, locale: session.topic.locale } : null
    };
  },

  async listSessions({ userId }: { userId?: string }) {
    const where = userId ? { userId } : {};
    const sessions = await prisma.session.findMany({
      where,
      orderBy: { startedAt: "desc" },
      include: {
        score: true,
        category: true,
        rubric: true
      },
      take: 50
    });

    return sessions.map((session) => ({
      id: session.id,
      startedAt: session.startedAt,
      endedAt: session.endedAt,
      category: session.category.name,
      rubric: session.rubric.name,
      rubricVersion: session.rubricVersion,
      finalScore: session.score?.finalScore ?? null
    }));
  },

  async getSessionById(id: string) {
    const session = await prisma.session.findUnique({
      where: { id },
      include: {
        topic: true,
        category: true,
        rubric: true,
        score: true,
        transcript: true,
        azureMetric: true,
        recordings: true
      }
    });
    if (!session) {
      return null;
    }

    return {
      id: session.id,
      startedAt: session.startedAt,
      endedAt: session.endedAt,
      durationMs: session.durationMs,
      mastraRunId: session.mastraRunId,
      modelVersionHash: session.modelVersionHash,
      category: session.category?.name,
      rubric: session.rubric
        ? { id: session.rubric.id, name: session.rubric.name, version: session.rubric.version }
        : null,
      topic: session.topic
        ? { id: session.topic.id, text: session.topic.text, locale: session.topic.locale }
        : null,
      transcript: session.transcript
        ? {
            text: session.transcript.text,
            wordsPerMinute: session.transcript.wpm,
            fillerWords: session.transcript.fillerJson,
            pauseRatio: session.transcript.pauseRatio,
            durationMs: session.transcript.durationMs,
            sentenceVariance: session.transcript.sentenceVariance,
            totalWords: session.transcript.totalWords,
            totalSentences: session.transcript.totalSentences
          }
        : null,
      azureMetrics: session.azureMetric
        ? {
            accuracy: session.azureMetric.accuracy,
            fluency: session.azureMetric.fluency,
            prosody: session.azureMetric.prosody,
            raw: session.azureMetric.rawJson
          }
        : null,
      score: session.score
        ? {
            finalScore: session.score.finalScore,
            subscores: session.score.subscoresJson,
            rubricId: session.score.rubricId,
            rubricVersion: session.score.rubricVersion
          }
        : null,
      recordings: session.recordings.map((recording) => ({
        id: recording.id,
        audioUrl: recording.audioUrl,
        durationMs: recording.durationMs,
        mime: recording.mime
      }))
    };
  }
};
