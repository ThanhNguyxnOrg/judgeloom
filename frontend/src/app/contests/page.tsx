"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Trophy, Lock } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { ContestItem } from "@/lib/types";
import { formatDate } from "@/lib/cn";

export default function ContestsPage() {
  const { data: contests, isLoading, error } = useQuery({
    queryKey: ["contests"],
    queryFn: () => apiFetch<ContestItem[]>("/api/contests/", { auth: false }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Contests</h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          Live and virtual competitions with ICPC, IOI, AtCoder, and ECOO scoring formats.
        </p>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-sm text-[var(--fg-muted)]">Loading contests...</div>
      ) : error ? (
        <div className="py-12 text-center text-sm text-rose-600">
          Could not load contests. Make sure the Django API is running.
        </div>
      ) : !contests || contests.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--fg-muted)]">
          No visible contests yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {contests.map((c) => (
            <Link
              key={c.key}
              href={`/contests/${encodeURIComponent(c.key)}`}
              className="block rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 jl-card-hover"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-[var(--accent)]" />
                    <h2 className="truncate text-base font-semibold text-[var(--fg)]">{c.name}</h2>
                  </div>
                  <p className="mt-1 jl-mono text-xs text-[var(--fg-muted)]">{c.key}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {c.is_rated && (
                    <span className="rounded-full border border-[#9ab83b]/50 bg-[#c9e36e]/25 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#182b35] dark:text-[#d9f08a]">
                      Rated
                    </span>
                  )}
                  {c.is_frozen && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-sky-700 dark:text-sky-300">
                      <Lock className="h-2.5 w-2.5" /> Frozen
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs text-[var(--fg-muted)]">
                <span>
                  {formatDate(c.start_time)} → {formatDate(c.end_time)}
                </span>
                <span className="jl-mono uppercase">{c.format_name ?? "default"}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
