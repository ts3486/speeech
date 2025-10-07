import { randomUUID } from "node:crypto";

export type MastraSpan = {
  runId: string;
  name: string;
  detail?: Record<string, unknown>;
  startedAt: Date;
  endedAt?: Date;
  status?: "success" | "error";
  error?: string;
};

const spans = new Map<string, MastraSpan[]>();

export function startMastraRun(name: string, detail?: Record<string, unknown>) {
  const runId = randomUUID();
  const span: MastraSpan = {
    runId,
    name,
    detail,
    startedAt: new Date()
  };
  spans.set(runId, [span]);
  if (process.env.MASTRA_TRACING_ENABLED === "true") {
    console.log(`[mastra] run start ${runId}`, detail ?? {});
  }
  return { runId, span };
}

export function appendSpan(runId: string, name: string, detail?: Record<string, unknown>) {
  const span: MastraSpan = {
    runId,
    name,
    detail,
    startedAt: new Date()
  };
  spans.get(runId)?.push(span);
  if (process.env.MASTRA_TRACING_ENABLED === "true") {
    console.log(`[mastra] span ${runId} -> ${name}`, detail ?? {});
  }
  return span;
}

export function completeSpan(span: MastraSpan, status: "success" | "error", error?: unknown) {
  span.endedAt = new Date();
  span.status = status;
  span.error = error instanceof Error ? error.message : undefined;
  if (process.env.MASTRA_TRACING_ENABLED === "true") {
    console.log(`[mastra] span end ${span.runId} -> ${span.name}`, {
      status,
      error: span.error
    });
  }
}

export function endMastraRun(runId: string, status: "success" | "error", error?: unknown) {
  const spanList = spans.get(runId);
  const rootSpan = spanList?.[0];
  if (rootSpan) {
    rootSpan.endedAt = new Date();
    rootSpan.status = status;
    rootSpan.error = error instanceof Error ? error.message : undefined;
  }
  if (process.env.MASTRA_TRACING_ENABLED === "true") {
    console.log(`[mastra] run end ${runId}`, { status, error: rootSpan?.error });
  }
  spans.delete(runId);
}
