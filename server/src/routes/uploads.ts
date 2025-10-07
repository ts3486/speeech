import { Router } from "express";
import { z } from "zod";

import { storageService } from "../services/storageService";

const uploadRequestSchema = z.object({
  sessionId: z.string(),
  contentType: z.string().default("audio/webm")
});

export const uploadsRouter = Router();

uploadsRouter.post("/", async (req, res, next) => {
  try {
    const payload = uploadRequestSchema.parse(req.body);
    const url = await storageService.getSignedUploadUrl(payload);
    res.status(201).json(url);
  } catch (error) {
    next(error);
  }
});
