"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api } from "@/lib/api";
import type { SessionCreateResponse } from "@/lib/types";
import { formatDate, formatScore } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

const DEFAULT_TIME_LIMIT = 180;

function useLocalUserId() {
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const stored = window.localStorage.getItem("speeech.userId");
    if (stored) {
      setUserId(stored);
    }
  }, []);

  const save = (id: string) => {
    window.localStorage.setItem("speeech.userId", id);
    setUserId(id);
  };

  return { userId, save } as const;
}

export function HomeScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { userId, save } = useLocalUserId();
  const [locale, setLocale] = useState<"en" | "ja">("en");
  const [timeLimit, setTimeLimit] = useState<number>(DEFAULT_TIME_LIMIT);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [rubricId, setRubricId] = useState<string | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ["categories"],
    queryFn: api.getCategories
  });
  const rubricsQuery = useQuery({
    queryKey: ["rubrics"],
    queryFn: api.getRubrics
  });
  const recentSessionsQuery = useQuery({
    queryKey: ["sessions", userId],
    queryFn: () => api.listSessions(userId ?? undefined),
    enabled: Boolean(userId)
  });

  const createSessionMutation = useMutation({
    mutationFn: api.createSession,
    onSuccess: (session: SessionCreateResponse) => {
      if (session.userId) {
        save(session.userId);
      }
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      toast.success("Session created", { description: "Redirecting to practice" });
      router.push(`/practice?sessionId=${session.id}`);
    },
    onError: (error: unknown) => {
      toast.error("Failed to create session", { description: (error as Error).message });
    }
  });

  useEffect(() => {
    if (!rubricId && rubricsQuery.data?.length) {
      setRubricId(rubricsQuery.data[0].id);
    }
  }, [rubricId, rubricsQuery.data]);

  useEffect(() => {
    if (!categoryId && categoriesQuery.data?.length) {
      setCategoryId(categoriesQuery.data[0].id);
    }
  }, [categoryId, categoriesQuery.data]);

  const selectedRubric = useMemo(() => {
    return rubricsQuery.data?.find((rubric) => rubric.id === rubricId);
  }, [rubricId, rubricsQuery.data]);

  const topicsForLocale = useMemo(() => {
    if (!categoryId || !categoriesQuery.data) return [];
    const category = categoriesQuery.data.find((cat) => cat.id === categoryId);
    return category?.topics.filter((topic) => topic.locale === locale) ?? [];
  }, [categoriesQuery.data, categoryId, locale]);

  const handleStart = () => {
    if (!categoryId || !rubricId) {
      toast.error("Select a category and rubric to continue");
      return;
    }
    createSessionMutation.mutate({
      userId: userId ?? undefined,
      categoryId,
      rubricId,
      locale,
      timeLimitSec: timeLimit
    });
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10">
      <section className="flex flex-col gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">Your AI speaking coach</h1>
          <p className="mt-2 text-muted-foreground">
            Pick a scenario, practice live with instant hints, and receive rubric-based scoring with
            actionable coaching in under ten seconds.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
          <Badge variant="success">Latency &lt; 200 ms</Badge>
          <Badge variant="outline">OpenAI Realtime</Badge>
          <Badge variant="outline">Azure Speech Pronunciation</Badge>
          <Badge variant="outline">Mastra Orchestrated</Badge>
        </div>
      </section>

      <section className="grid gap-8 md:grid-cols-[2fr,3fr]">
        <Card className="flex flex-col gap-4">
          <div className="flex flex-col gap-3">
            <Label htmlFor="category">Topic category</Label>
            {categoriesQuery.isLoading && <Skeleton className="h-10 w-full" />}
            {categoriesQuery.data && (
              <Select
                id="category"
                value={categoryId ?? undefined}
                onChange={(event) => setCategoryId(event.target.value)}
                options={categoriesQuery.data.map((category) => ({
                  value: category.id,
                  label: category.name
                }))}
              />
            )}
          </div>

          <div className="flex flex-col gap-3">
            <Label htmlFor="locale">Language</Label>
            <Select
              id="locale"
              value={locale}
              onChange={(event) => setLocale(event.target.value as "en" | "ja")}
              options={[
                { value: "en", label: "English" },
                { value: "ja", label: "日本語" }
              ]}
            />
          </div>

          <div className="flex flex-col gap-3">
            <Label htmlFor="rubric">Rubric</Label>
            {rubricsQuery.isLoading && <Skeleton className="h-10 w-full" />}
            {rubricsQuery.data && (
              <Select
                id="rubric"
                value={rubricId ?? undefined}
                onChange={(event) => setRubricId(event.target.value)}
                options={rubricsQuery.data.map((rubric) => ({
                  value: rubric.id,
                  label: `${rubric.name} (${rubric.version})`
                }))}
              />
            )}
          </div>

          <div className="flex flex-col gap-3">
            <Label htmlFor="timeLimit">Time limit (seconds)</Label>
            <Select
              id="timeLimit"
              value={String(timeLimit)}
              onChange={(event) => setTimeLimit(Number(event.target.value))}
              options={[120, 180, 240].map((value) => ({
                value: String(value),
                label: `${value} seconds`
              }))}
            />
          </div>

          <Button onClick={handleStart} disabled={createSessionMutation.isPending} className="mt-2">
            {createSessionMutation.isPending ? "Creating session…" : "Start practice"}
          </Button>
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">What you&apos;ll practice</h2>
          <div className="grid gap-2 text-sm text-muted-foreground">
            <p>
              Select a category, then choose from curated topics. During practice we stream your
              microphone audio to OpenAI Realtime for coaching nudges and to Azure Speech for high
              precision pronunciation analysis.
            </p>
            <p>
              After you finish, Mastra orchestrates scoring agents to evaluate each rubric dimension,
              combines Azure metrics with speech features like fillers per minute and pause ratio,
              and returns a weighted final score with three focused suggestions.
            </p>
            <p>
              Sessions stay local by default. Add real keys to sync with AWS App Runner, PostgreSQL,
              and S3 when you&apos;re ready for production traffic.
            </p>
          </div>
          <div className="rounded-lg border border-dashed border-primary/40 p-4 text-sm">
            <p className="font-medium">Upcoming topics ({topicsForLocale.length})</p>
            <ul className="mt-2 grid gap-1 text-muted-foreground">
              {topicsForLocale.slice(0, 5).map((topic) => (
                <li key={topic.id}>• {topic.text}</li>
              ))}
              {topicsForLocale.length === 0 && (
                <li className="italic text-muted-foreground">Switch locale to view prompts.</li>
              )}
            </ul>
          </div>
          {selectedRubric && (
            <div className="rounded-lg border border-border/70 p-4 text-sm">
              <p className="font-medium">Rubric weights</p>
              <ul className="mt-2 grid gap-1">
                {Object.entries(selectedRubric.json.weights).map(([key, weight]) => (
                  <li key={key} className="flex items-center justify-between">
                    <span className="capitalize text-muted-foreground">{key.replace(/_/g, " ")}</span>
                    <span className="font-medium text-foreground">{Math.round(weight * 100)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </section>

      {recentSessionsQuery.data && recentSessionsQuery.data.length > 0 && (
        <section className="grid gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent sessions</h2>
            <Button variant="ghost" asChild>
              <Link href="/history">View all</Link>
            </Button>
          </div>
          <div className="overflow-hidden rounded-xl border border-border/60">
            <table className="min-w-full divide-y divide-border/60 text-sm">
              <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Category</th>
                  <th className="px-4 py-3 text-left">Rubric</th>
                  <th className="px-4 py-3 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {recentSessionsQuery.data.slice(0, 5).map((session) => (
                  <tr key={session.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(session.startedAt)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{session.category}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {session.rubric} ({session.rubricVersion})
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-foreground">
                      {formatScore(session.finalScore)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
