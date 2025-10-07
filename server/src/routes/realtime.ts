import { Router } from "express";
import { z } from "zod";

import { realtimeService } from "../services/realtimeService";

const offerSchema = z.object({
  sdp: z.string(),
  model: z.string().optional()
});

export const realtimeRouter = Router();

realtimeRouter.post("/offer", async (req, res, next) => {
  try {
    const payload = offerSchema.parse(req.body);
    const answer = await realtimeService.handleOffer(payload);
    res.type("application/sdp").send(answer);
  } catch (error) {
    next(error);
  }
});

realtimeRouter.post("/token", async (_req, res, next) => {
  try {
    const token = await realtimeService.issueEphemeralToken();
    res.json(token);
  } catch (error) {
    next(error);
  }
});
