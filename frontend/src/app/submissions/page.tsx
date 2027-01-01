"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import type { SubmissionItem, SubmissionPage } from "@/lib/types";
import { formatDate, formatMemoryKb, formatTimeMs } from "@/lib/cn";
import { VerdictBadge } from "@/components/verdict-badge";

export default function SubmissionsPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["submissions"],
    queryFn: () => apiFetch<SubmissionPage | SubmissionItem[]>("/api/submissions/"),
    refetchInterval: 8_000,
  });

  const items = Array.isArray(data) ? data : (data?.items ?? []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Submissions</h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          Recent verdicts across the judge queue. Updates automatically every 8 seconds.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/70 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Verdict</th>
                <th className="px-4 py-3">Problem</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Lang</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Memory</th>
                <th className="px-4 py-3 text-right">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[var(--fg-muted)]">
                    Loading submissions...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-rose-600">
                    Sign in or start the API server to view submissions.
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[var(--fg-muted)]">
                    No submissions yet.
                  </td>
                </tr>
              ) : (
                items.map((s) => (
                  <tr key={s.id} className="hover:bg-[var(--surface-subtle)]/50">
                    <td className="px-4 py-3 jl-mono text-xs">
                      <Link
                        href={`/submissions/${s.id}`}
                        className="font-semibold text-[var(--accent)] hover:underline"
                      >
                        #{s.id}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <VerdictBadge result={s.result} status={s.status} />
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {s.problem_code ? (
                        <Link
                          href={`/problems/${encodeURIComponent(s.problem_code)}`}
                          className="hover:text-[var(--accent)]"
                        >
                          {s.problem_name ?? s.problem_code}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3 text-[var(--fg-muted)]">{s.username ?? "—"}</td>
                    <td className="px-4 py-3 jl-mono text-xs">{s.language_key ?? "—"}</td>
                    <td className="px-4 py-3 jl-mono text-xs text-[var(--fg-muted)]">
                      {formatTimeMs(s.time)}
                    </td>
                    <td className="px-4 py-3 jl-mono text-xs text-[var(--fg-muted)]">
                      {formatMemoryKb(s.memory)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-[var(--fg-muted)]">
                      {formatDate(s.created_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
