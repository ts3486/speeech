import { Router } from "express";
import { z } from "zod";

import { analyticsService } from "../services/analyticsService";

const azurePayloadSchema = z.object({
  sessionId: z.string(),
  blobUrl: z.string().url()
});

export const analyticsRouter = Router();

analyticsRouter.post("/azure", async (req, res, next) => {
  try {
    const payload = azurePayloadSchema.parse(req.body);
    const result = await analyticsService.storeAzureMetrics(payload);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});
