import { runPostSessionScore } from "../lib/mastra/workflows/postSessionScore";

export const scoringService = {
  async triggerScore(sessionId: string) {
    return runPostSessionScore({ sessionId });
  },

  async rescore(sessionId: string, rubricVersion?: string) {
    return runPostSessionScore({ sessionId, rubricVersionOverride: rubricVersion });
  }
};
