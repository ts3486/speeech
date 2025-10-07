import { Router } from "express";
import { z } from "zod";

import { sessionService } from "../services/sessionService";

const createSessionSchema = z.object({
  userId: z.string().optional(),
  categoryId: z.string(),
  rubricId: z.string(),
  locale: z.enum(["en", "ja"]),
  timeLimitSec: z.number().int().positive().max(1800)
});

export const sessionRouter = Router();
export const sessionsRouter = Router();

sessionRouter.post("/", async (req, res, next) => {
  try {
    const payload = createSessionSchema.parse(req.body);
    const session = await sessionService.createSession(payload);
    res.status(201).json(session);
  } catch (error) {
    next(error);
  }
});

sessionsRouter.get("/", async (req, res, next) => {
  try {
    const userId = req.query.userId?.toString();
    const sessions = await sessionService.listSessions({ userId });
    res.json({ sessions });
  } catch (error) {
    next(error);
  }
});

sessionsRouter.get("/:id", async (req, res, next) => {
  try {
    const session = await sessionService.getSessionById(req.params.id);
    if (!session) {
      res.status(404).json({ error: "Session not found" });
      return;
    }
    res.json(session);
  } catch (error) {
    next(error);
  }
});
