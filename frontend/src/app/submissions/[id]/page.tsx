"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { apiFetch, buildWsUrl } from "@/lib/api";
import type { SubmissionItem, SubmissionTestCase } from "@/lib/types";
import { formatDate, formatMemoryKb, formatTimeMs } from "@/lib/cn";
import { VerdictBadge } from "@/components/verdict-badge";

export default function SubmissionDetailPage() {
  const params = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const id = params.id;

  const { data: submission, isLoading, error } = useQuery({
    queryKey: ["submission", id],
    queryFn: () => apiFetch<SubmissionItem>(`/api/submissions/${encodeURIComponent(id)}`),
  });

  const { data: cases } = useQuery({
    queryKey: ["submission-cases", id],
    queryFn: () =>
      apiFetch<SubmissionTestCase[]>(`/api/submissions/${encodeURIComponent(id)}/cases`),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (!submission || submission.result) return;
    const url = buildWsUrl(`/ws/submissions/${id}/`);
    if (!url) return;
    const ws = new WebSocket(url);
    ws.onmessage = () => {
      queryClient.invalidateQueries({ queryKey: ["submission", id] });
      queryClient.invalidateQueries({ queryKey: ["submission-cases", id] });
    };
    return () => ws.close();
  }, [id, submission, queryClient]);

  if (isLoading) {
    return <div className="py-16 text-center text-sm text-[var(--fg-muted)]">Loading...</div>;
  }
  if (error || !submission) {
    return (
      <div className="py-16 text-center text-sm text-rose-600">
        Submission not found or you do not have permission to view it.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/submissions"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] jl-press"
            aria-label="Back to submissions"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold jl-mono">Submission #{submission.id}</h1>
              <VerdictBadge result={submission.result} status={submission.status} />
            </div>
            <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
              {submission.problem_code && (
                <>
                  Problem{" "}
                  <Link
                    href={`/problems/${encodeURIComponent(submission.problem_code)}`}
                    className="font-semibold text-[var(--accent)] hover:underline"
                  >
                    {submission.problem_code}
                  </Link>{" "}
                  ·{" "}
                </>
              )}
              {submission.language_key} · {formatDate(submission.created_at)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs jl-mono">
          <span>Points: {submission.points ?? "—"}</span>
          <span>Time: {formatTimeMs(submission.time)}</span>
          <span>Memory: {formatMemoryKb(submission.memory)}</span>
        </div>
      </div>

      {cases && cases.length > 0 && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="mb-3 text-sm font-semibold">Test cases</h2>
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6">
            {cases.map((tc, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="jl-mono text-[var(--fg-muted)]">
                    #{tc.case_number ?? tc.case_index ?? idx + 1}
                  </span>
                  <VerdictBadge result={tc.result} status={tc.status} />
                </div>
                <div className="mt-2 flex justify-between text-[11px] text-[var(--fg-muted)] jl-mono">
                  <span>{formatTimeMs(tc.time)}</span>
                  <span>{formatMemoryKb(tc.memory)}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {submission.compiler_output && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="mb-2 text-sm font-semibold">Compiler output</h2>
          <pre className="jl-mono overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 text-xs text-rose-700 dark:text-rose-300">
            {submission.compiler_output}
          </pre>
        </section>
      )}

      {submission.source_code && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="mb-2 text-sm font-semibold">Source code</h2>
          <pre className="jl-mono overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 text-[13px] leading-6">
            {submission.source_code}
          </pre>
        </section>
      )}
    </div>
  );
}
