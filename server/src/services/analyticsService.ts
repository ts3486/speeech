import { azureSpeech } from "../lib/azure";
import { metrics } from "../lib/metrics";
import { prisma } from "../lib/prisma";

export const analyticsService = {
  async storeAzureMetrics({ sessionId, blobUrl }: { sessionId: string; blobUrl: string }) {
    const existingSession = await prisma.session.findUnique({ where: { id: sessionId } });
    if (!existingSession) {
      throw new Error(`Session ${sessionId} not found`);
    }

    const assessment = await azureSpeech.assessPronunciation({ sessionId, blobUrl, locale: existingSession.locale });

    const { transcript, metrics: azureMetrics, words, durationMs } = assessment;

    const featureResult = metrics.computeSpeechFeatures({
      transcript,
      words,
      locale: existingSession.locale,
      durationMs
    });

    const transcriptRecord = await prisma.transcript.upsert({
      where: { sessionId },
      update: {
        text: transcript,
        wpm: featureResult.wordsPerMinute,
        fillerJson: featureResult.fillerWords,
        pauseRatio: featureResult.pauseRatio,
        durationMs: featureResult.durationMs,
        sentenceVariance: featureResult.sentenceLengthVariance,
        totalWords: featureResult.totalWords,
        totalSentences: featureResult.totalSentences
      },
      create: {
        sessionId,
        text: transcript,
        wpm: featureResult.wordsPerMinute,
        fillerJson: featureResult.fillerWords,
        pauseRatio: featureResult.pauseRatio,
        durationMs: featureResult.durationMs,
        sentenceVariance: featureResult.sentenceLengthVariance,
        totalWords: featureResult.totalWords,
        totalSentences: featureResult.totalSentences
      }
    });

    const azureRecord = await prisma.azureMetrics.upsert({
      where: { sessionId },
      update: {
        accuracy: azureMetrics.pronunciationAccuracy,
        fluency: azureMetrics.fluency,
        prosody: azureMetrics.prosody,
        rawJson: assessment.raw
      },
      create: {
        sessionId,
        accuracy: azureMetrics.pronunciationAccuracy,
        fluency: azureMetrics.fluency,
        prosody: azureMetrics.prosody,
        rawJson: assessment.raw
      }
    });

    await prisma.session.update({
      where: { id: sessionId },
      data: { durationMs }
    });

    return {
      recording: await prisma.recording.create({
        data: {
          sessionId,
          audioUrl: blobUrl,
          mime: "audio/webm",
          durationMs
        }
      }),
      sessionId,
      transcriptId: transcriptRecord.id,
      azureMetricsId: azureRecord.id,
      features: featureResult,
      azureMetrics
    };
  }
};
