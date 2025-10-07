"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import type { SessionSummary } from "@/lib/types";
import { formatDate, formatScore } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function useUserId() {
  const [userId, setUserId] = useState<string | null>(null);
  useEffect(() => {
    const stored = window.localStorage.getItem("speeech.userId");
    if (stored) {
      setUserId(stored);
    }
  }, []);
  return userId;
}

export function HistoryScreen() {
  const userId = useUserId();
  const sessionsQuery = useQuery<SessionSummary[]>({
    queryKey: ["sessions", userId],
    queryFn: () => api.listSessions(userId ?? undefined),
    enabled: Boolean(userId),
    refetchInterval: 15000
  });

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-10">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">History</h1>
          <p className="text-sm text-muted-foreground">Your last 50 sessions with rubric and score.</p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/">New session</Link>
        </Button>
      </header>

      {!userId && (
        <Card className="border-dashed border-amber-400 bg-amber-50 p-6 text-amber-900">
          <p className="font-medium">No sessions yet</p>
          <p className="text-sm">Create your first practice run to populate history.</p>
        </Card>
      )}

      {sessionsQuery.isLoading && <Skeleton className="h-48 w-full" />}

      {sessionsQuery.data && sessionsQuery.data.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-border/60">
          <table className="min-w-full divide-y divide-border/60">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Date
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Category
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Rubric
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Score
                </th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50 bg-background/60">
              {sessionsQuery.data.map((session) => (
                <tr key={session.id} className="hover:bg-muted/40">
                  <td className="px-4 py-3 text-sm text-foreground">{formatDate(session.startedAt)}</td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{session.category}</td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {session.rubric} ({session.rubricVersion})
                  </td>
                  <td className="px-4 py-3 text-right text-sm font-semibold text-foreground">
                    {formatScore(session.finalScore)}
                  </td>
                  <td className="px-4 py-3 text-right text-sm">
                    <Link href={`/results/${session.id}`} className="text-primary hover:underline">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {sessionsQuery.data && sessionsQuery.data.length === 0 && userId && (
        <Card className="border-dashed border-muted-foreground/50 bg-muted/30 p-6 text-sm text-muted-foreground">
          No sessions recorded yet. Start a practice session to see analytics here.
        </Card>
      )}
    </main>
  );
}
