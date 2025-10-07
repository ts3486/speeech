import { prisma } from "../../prisma";
import { mastraMemory } from "../memory";
import { scoreWithRubric } from "../agents/scoringAgent";
import { appendSpan, completeSpan, endMastraRun, startMastraRun } from "../tracing/tracer";
import type { SpeechFeatures } from "../../metrics";

type WorkflowInput = {
  sessionId: string;
  rubricVersionOverride?: string;
};

export async function runPostSessionScore({ sessionId, rubricVersionOverride }: WorkflowInput) {
  const { runId } = startMastraRun("postSessionScore", { sessionId });

  try {
    const fetchSpan = appendSpan(runId, "fetchSession", { sessionId });
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        rubric: true,
        transcript: true,
        azureMetric: true,
        score: true
      }
    });
    completeSpan(fetchSpan, "success");

    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }
    if (!session.transcript || !session.azureMetric) {
      throw new Error("Session is missing transcript or Azure metrics");
    }

    const rubric =
      rubricVersionOverride && rubricVersionOverride !== session.rubricVersion
        ? await prisma.rubric.findUnique({
            where: { id_version: { id: session.rubricId, version: rubricVersionOverride } }
          })
        : session.rubric;

    if (!rubric) {
      throw new Error("Rubric not found for scoring");
    }

    const rubricJson = rubric.json as {
      weights: Record<string, number>;
      descriptors: Record<string, string>;
    };

    const features: SpeechFeatures = {
      durationMs: session.transcript.durationMs,
      totalWords: session.transcript.totalWords,
      wordsPerMinute: session.transcript.wpm,
      fillerWords: session.transcript.fillerJson as unknown as SpeechFeatures["fillerWords"],
      pauseRatio: session.transcript.pauseRatio,
      sentenceLengthVariance: session.transcript.sentenceVariance,
      totalSentences: session.transcript.totalSentences
    };

    const computeSpan = appendSpan(runId, "invokeScoringAgent", { rubricId: rubric.id });
    const scoring = await scoreWithRubric({
      rubric: {
        id: rubric.id,
        name: rubric.name,
        version: rubric.version,
        weights: rubricJson.weights,
        descriptors: rubricJson.descriptors
      },
      transcript: session.transcript.text,
      locale: session.locale as "en" | "ja",
      features,
      azure: {
        pronunciationAccuracy: session.azureMetric.accuracy,
        fluency: session.azureMetric.fluency,
        prosody: session.azureMetric.prosody
      }
    });
    completeSpan(computeSpan, "success");

    const persistSpan = appendSpan(runId, "persistScore", { score: scoring.finalScore });
    const scoreRecord = await prisma.score.upsert({
      where: { sessionId },
      update: {
        rubricId: rubric.id,
        rubricVersion: rubric.version,
        subscoresJson: scoring.subscores,
        finalScore: scoring.finalScore
      },
      create: {
        sessionId,
        rubricId: rubric.id,
        rubricVersion: rubric.version,
        subscoresJson: scoring.subscores,
        finalScore: scoring.finalScore
      }
    });

    await prisma.session.update({
      where: { id: sessionId },
      data: {
        mastraRunId: runId,
        updatedAt: new Date()
      }
    });
    completeSpan(persistSpan, "success");

    const weakness = Object.entries(scoring.subscores).sort(
      (a, b) => a[1].score - b[1].score
    )[0];

    if (weakness) {
      await mastraMemory.set(session.userId, "chronicIssues", {
        lastWeakness: weakness[0],
        score: weakness[1].score,
        suggestion: scoring.suggestions[0]
      });
    }

    await mastraMemory.set(session.userId, "lastRubric", {
      rubricId: rubric.id,
      version: rubric.version,
      finalScore: scoring.finalScore
    });

    endMastraRun(runId, "success");

    return {
      sessionId,
      runId,
      scoreId: scoreRecord.id,
      scoring
    };
  } catch (error) {
    endMastraRun(runId, "error", error);
    throw error;
  }
}
