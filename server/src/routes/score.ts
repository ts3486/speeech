import { Router } from "express";
import { z } from "zod";

import { scoringService } from "../services/scoringService";

const triggerScoreSchema = z.object({
  sessionId: z.string()
});

const rescoreSchema = z.object({
  sessionId: z.string(),
  rubricVersion: z.string().optional()
});

export const scoreRouter = Router();
export const rescoreRouter = Router();

scoreRouter.post("/", async (req, res, next) => {
  try {
    const payload = triggerScoreSchema.parse(req.body);
    const result = await scoringService.triggerScore(payload.sessionId);
    res.status(202).json(result);
  } catch (error) {
    next(error);
  }
});

rescoreRouter.post("/", async (req, res, next) => {
  try {
    const payload = rescoreSchema.parse(req.body);
    const result = await scoringService.rescore(payload.sessionId, payload.rubricVersion);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});
