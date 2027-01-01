"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Lock, Play, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import type { ContestItem, ContestProblemItem, RankingEntry } from "@/lib/types";
import { formatDate } from "@/lib/cn";

export default function ContestDetailPage() {
  const params = useParams<{ key: string }>();
  const key = decodeURIComponent(params.key);
  const queryClient = useQueryClient();
  const { accessToken } = useAuthStore();

  const { data: contest, isLoading } = useQuery({
    queryKey: ["contest", key],
    queryFn: () => apiFetch<ContestItem>(`/api/contests/${encodeURIComponent(key)}`),
  });

  const { data: problems } = useQuery({
    queryKey: ["contest-problems", key],
    queryFn: () =>
      apiFetch<ContestProblemItem[]>(`/api/contests/${encodeURIComponent(key)}/problems`),
  });

  const { data: ranking } = useQuery({
    queryKey: ["contest-ranking", key],
    queryFn: () => apiFetch<RankingEntry[]>(`/api/contests/${encodeURIComponent(key)}/ranking`),
    refetchInterval: 15_000,
  });

  const joinMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/contests/${encodeURIComponent(key)}/join`, { method: "POST" }),
    onSuccess: () => {
      toast.success("Joined contest");
      queryClient.invalidateQueries({ queryKey: ["contest-ranking", key] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const virtualMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/contests/${encodeURIComponent(key)}/virtual`, { method: "POST" }),
    onSuccess: () => toast.success("Started virtual participation"),
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading || !contest) {
    return <div className="py-16 text-center text-sm text-[var(--fg-muted)]">Loading contest...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <Link
            href="/contests"
            className="mt-1 inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] jl-press"
            aria-label="Back to contests"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{contest.name}</h1>
              {contest.is_frozen && (
                <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/40 bg-sky-500/10 px-2.5 py-0.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
                  <Lock className="h-3 w-3" /> Frozen
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[var(--fg-muted)]">
              {formatDate(contest.start_time)} → {formatDate(contest.end_time)} · format:{" "}
              <span className="jl-mono uppercase">{contest.format_name ?? "default"}</span>
            </p>
          </div>
        </div>

        {accessToken && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => joinMutation.mutate()}
              disabled={joinMutation.isPending}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-fg)] jl-press"
            >
              <UserPlus className="h-4 w-4" /> Join
            </button>
            <button
              type="button"
              onClick={() => virtualMutation.mutate()}
              disabled={virtualMutation.isPending}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium jl-press"
            >
              <Play className="h-3.5 w-3.5" /> Virtual
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-3 lg:col-span-1">
          <h2 className="text-base font-semibold">Problems</h2>
          <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
            {!problems || problems.length === 0 ? (
              <div className="p-6 text-center text-sm text-[var(--fg-muted)]">
                No problems attached yet.
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {problems.map((p) => (
                  <Link
                    key={p.problem_code}
                    href={`/problems/${encodeURIComponent(p.problem_code)}`}
                    className="flex items-center justify-between px-4 py-3 hover:bg-[var(--surface-subtle)]/50"
                  >
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--surface-subtle)] text-xs font-bold jl-mono text-[var(--accent)]">
                        {p.label}
                      </span>
                      <span className="text-sm font-medium">{p.problem_name ?? p.problem_code}</span>
                    </div>
                    <span className="jl-mono text-xs text-[var(--fg-muted)]">{p.points} pts</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="space-y-3 lg:col-span-2">
          <h2 className="text-base font-semibold">Scoreboard</h2>
          <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/70 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Participant</th>
                  <th className="px-4 py-3 text-right">Score</th>
                  <th className="px-4 py-3 text-right">Tiebreaker</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {!ranking || ranking.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-[var(--fg-muted)]">
                      No participants on the scoreboard yet.
                    </td>
                  </tr>
                ) : (
                  ranking.map((entry) => (
                    <tr key={entry.user_id} className="hover:bg-[var(--surface-subtle)]/40">
                      <td className="px-4 py-3 jl-mono font-semibold text-[var(--accent)]">
                        {entry.rank}
                      </td>
                      <td className="px-4 py-3 font-medium">{entry.username}</td>
                      <td className="px-4 py-3 text-right jl-mono font-semibold">{entry.score}</td>
                      <td className="px-4 py-3 text-right jl-mono text-xs text-[var(--fg-muted)]">
                        {entry.tiebreaker ?? 0}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
