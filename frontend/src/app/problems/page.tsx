"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Clock, HardDrive } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { ProblemListItem } from "@/lib/types";
import { formatMemoryKb, formatTimeMs } from "@/lib/cn";

export default function ProblemsPage() {
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["problems", search, difficulty],
    queryFn: () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (difficulty) params.set("difficulty", difficulty);
      const qs = params.toString();
      return apiFetch<ProblemListItem[] | { results?: ProblemListItem[]; items?: ProblemListItem[] }>(
        `/api/problems/${qs ? `?${qs}` : ""}`
      );
    },
  });

  const items = Array.isArray(data) ? data : (data?.results ?? data?.items ?? []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Problemset</h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Browse problems, inspect constraints, and submit solutions for real sandbox judging.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code or title..."
              className="h-9 w-56 rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            aria-label="Filter by difficulty"
            className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]"
          >
            <option value="">All levels</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/70 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Difficulty</th>
                <th className="px-4 py-3">Limits</th>
                <th className="px-4 py-3 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-[var(--fg-muted)]">
                    Loading problems...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-rose-600">
                    Could not load problems. Make sure the Django API is running at port 8000.
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-[var(--fg-muted)]">
                    No matching problems found.
                  </td>
                </tr>
              ) : (
                items.map((p) => (
                  <tr
                    key={p.code}
                    className="hover:bg-[var(--surface-subtle)]/50 transition-colors"
                  >
                    <td className="whitespace-nowrap px-4 py-3 jl-mono text-xs text-[var(--accent)]">
                      <Link href={`/problems/${encodeURIComponent(p.code)}`}>{p.code}</Link>
                    </td>
                    <td className="px-4 py-3 font-medium">
                      <Link
                        href={`/problems/${encodeURIComponent(p.code)}`}
                        className="hover:text-[var(--accent)]"
                      >
                        {p.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {p.difficulty ? (
                        <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-xs capitalize text-[var(--fg-muted)]">
                          {p.difficulty}
                        </span>
                      ) : (
                        <span className="text-[var(--fg-muted)]">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--fg-muted)]">
                      <span className="inline-flex items-center gap-3 jl-mono">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatTimeMs(p.time_limit)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <HardDrive className="h-3 w-3" />
                          {formatMemoryKb(p.memory_limit)}
                        </span>
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right jl-mono font-medium">
                      {p.points ?? "—"}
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
