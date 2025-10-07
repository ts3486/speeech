"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api } from "@/lib/api";
import type { SessionDetail } from "@/lib/types";
import { formatDate, formatScore } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MetricCard } from "./metric-card";
import { ScoreBar } from "./score-bar";
import { TranscriptViewer } from "./transcript-viewer";
import { MastraTraceLink } from "./mastra-trace-link";

export function ResultsScreen({ sessionId }: { sessionId: string }) {
  const queryClient = useQueryClient();
  const router = useRouter();

  const sessionQuery = useQuery<SessionDetail>({
    queryKey: ["session", sessionId],
    queryFn: () => api.getSessionDetail(sessionId),
    refetchInterval: 4000,
    refetchIntervalInBackground: true
  });

  const rescoreMutation = useMutation({
    mutationFn: () => api.rescore(sessionId, sessionQuery.data?.rubric?.version),
    onSuccess: () => {
      toast.success("Re-score triggered");
      queryClient.invalidateQueries({ queryKey: ["session", sessionId] });
    },
    onError: (error: unknown) => {
      toast.error("Failed to rescore", { description: (error as Error).message });
    }
  });

  const detail = sessionQuery.data;
  const isLoading = sessionQuery.isLoading;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold">Results summary</h1>
            <p className="text-sm text-muted-foreground">Session ID: {sessionId}</p>
            {detail?.mastraRunId && <MastraTraceLink runId={detail.mastraRunId} />}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => router.push(`/practice?sessionId=${sessionId}`)}>
              Retry now
            </Button>
            <Button variant="ghost" onClick={() => router.push("/")}>Home</Button>
            <Button onClick={() => rescoreMutation.mutate()} disabled={rescoreMutation.isPending}>
              {rescoreMutation.isPending ? "Rescoring…" : "Re-score"}
            </Button>
          </div>
        </div>
        <div className="flex gap-3 text-sm text-muted-foreground">
          <span>Started {detail?.startedAt ? formatDate(detail.startedAt) : "—"}</span>
          <span>Locale {detail?.topic?.locale ?? "—"}</span>
          <span>Rubric {detail?.rubric ? `${detail.rubric.name} (${detail.rubric.version})` : "—"}</span>
        </div>
      </header>

      {isLoading && <Card className="h-40 animate-pulse bg-muted" />}

      {detail && detail.score ? (
        <section className="grid gap-6 md:grid-cols-[2fr,1fr]">
          <Card className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Final score</p>
                <p className="text-4xl font-semibold text-foreground">{formatScore(detail.score.finalScore)}</p>
              </div>
              <Badge variant="outline">Model {detail.modelVersionHash}</Badge>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <MetricCard
                label="Azure pronunciation"
                value={`${Math.round(detail.azureMetrics?.accuracy ?? 0)}`}
                description="Accuracy of phonemes"
              />
              <MetricCard
                label="Azure fluency"
                value={`${Math.round(detail.azureMetrics?.fluency ?? 0)}`}
                description="Speech pace & smoothness"
              />
              <MetricCard
                label="Azure prosody"
                value={`${Math.round(detail.azureMetrics?.prosody ?? 0)}`}
                description="Stress & intonation"
              />
              <MetricCard
                label="Fillers per minute"
                value={`${detail.transcript?.fillerWords.perMinute.toFixed(2) ?? "0"}`}
                description={`${detail.transcript?.fillerWords.count ?? 0} filler words detected`}
              />
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {Object.entries(detail.score.subscores).map(([key, entry]) => (
                <ScoreBar key={key} label={key} score={entry.score} explanation={entry.why} />
              ))}
            </div>
          </Card>

          <Card className="flex flex-col gap-4">
            <p className="text-sm font-semibold text-muted-foreground">Action plan</p>
            <ul className="grid gap-3">
              {detail.score.suggestions.map((suggestion, index) => (
                <li key={index} className="rounded-lg border border-border/60 bg-background/60 p-3 text-sm">
                  {suggestion}
                </li>
              ))}
            </ul>
            {detail.recordings[0] && (
              <div className="flex flex-col gap-2">
                <p className="text-sm text-muted-foreground">Playback</p>
                <audio controls src={detail.recordings[0].audioUrl} className="w-full" />
              </div>
            )}
          </Card>
        </section>
      ) : (
        !isLoading && (
          <Card className="border-dashed border-primary/40 bg-primary/5 p-6 text-sm text-primary">
            Scoring is in progress. This view updates automatically when results are ready.
          </Card>
        )
      )}

      {detail?.transcript && (
        <section className="grid gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Transcript</h2>
            <span className="text-xs text-muted-foreground">
              {detail.transcript.wordsPerMinute.toFixed(1)} WPM • Pause ratio {detail.transcript.pauseRatio.toFixed(2)}
            </span>
          </div>
          <Card className="leading-relaxed">
            <TranscriptViewer transcript={detail.transcript.text} fillers={detail.transcript.fillerWords} />
          </Card>
        </section>
      )}
    </main>
  );
}
