import express from "express";
import cors from "cors";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { randomUUID } from "node:crypto";
import { ZodError } from "zod";

import { healthRouter } from "./routes/health";
import { realtimeRouter } from "./routes/realtime";
import { sessionRouter, sessionsRouter } from "./routes/sessions";
import { analyticsRouter } from "./routes/analytics";
import { rescoreRouter, scoreRouter } from "./routes/score";
import { uploadsRouter } from "./routes/uploads";
import { metadataRouter } from "./routes/metadata";
import { prisma } from "./lib/prisma";

export async function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(
    cors({
      origin: process.env.ALLOWED_ORIGIN?.split(",") ?? "*",
      credentials: true
    })
  );
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(
    pinoHttp({
      level: process.env.LOG_LEVEL ?? "info",
      autoLogging: true,
      genReqId: (req) => req.headers["x-request-id"]?.toString() ?? randomUUID()
    })
  );
  app.use(express.json({ limit: "5mb" }));
  app.use(express.urlencoded({ extended: true }));

  app.use("/healthz", healthRouter);
  app.use("/ready", healthRouter);
  app.use("/api/realtime", realtimeRouter);
  app.use("/api/session", sessionRouter);
  app.use("/api/analytics", analyticsRouter);
  app.use("/api/score", scoreRouter);
  app.use("/api/rescore", rescoreRouter);
  app.use("/api/upload-url", uploadsRouter);
  app.use("/api/sessions", sessionsRouter);
  app.use("/api/metadata", metadataRouter);

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err instanceof ZodError) {
      res.status(400).json({ error: "Invalid payload", issues: err.flatten() });
      return;
    }

    const status = err instanceof Error && "status" in err ? Number((err as any).status) : 500;
    const message = err instanceof Error ? err.message : "Internal Server Error";
    if (status >= 500) {
      console.error(err);
    }
    res.status(status).json({ error: message });
  });

  process.on("SIGTERM", async () => {
    await prisma.$disconnect();
    process.exit(0);
  });

  process.on("SIGINT", async () => {
    await prisma.$disconnect();
    process.exit(0);
  });

  return app;
}
