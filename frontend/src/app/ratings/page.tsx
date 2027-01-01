"use client";

import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch } from "@/lib/api";
import type { RatingHistoryItem } from "@/lib/types";
import { cn } from "@/lib/cn";

const SAMPLE_USERS = [
  { id: "4", label: "alice" },
  { id: "5", label: "bob" },
  { id: "2", label: "setter" },
  { id: "1", label: "admin" },
];

export default function RatingsPage() {
  const [userIdInput, setUserIdInput] = useState("4");
  const [activeUserId, setActiveUserId] = useState("4");

  const { data: history, isLoading, error } = useQuery({
    queryKey: ["rating-history", activeUserId],
    queryFn: () =>
      apiFetch<RatingHistoryItem[]>(`/api/ratings/history/${encodeURIComponent(activeUserId)}`, {
        auth: false,
      }),
    enabled: Boolean(activeUserId),
  });

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    if (userIdInput.trim()) setActiveUserId(userIdInput.trim());
  };

  const selectUser = (id: string) => {
    setUserIdInput(id);
    setActiveUserId(id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Ratings</h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Historical Elo-MMR progression across rated contests.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] p-1">
            {SAMPLE_USERS.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => selectUser(u.id)}
                className={cn(
                  "rounded px-2.5 py-1 text-xs font-medium jl-press",
                  activeUserId === u.id
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                )}
              >
                {u.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="number"
              min={1}
              value={userIdInput}
              onChange={(e) => setUserIdInput(e.target.value)}
              placeholder="User ID"
              aria-label="User ID"
              className="h-9 w-24 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm outline-none focus:border-[var(--accent)] jl-nums"
            />
            <button
              type="submit"
              className="h-9 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3.5 text-sm font-medium jl-card-hover jl-press"
            >
              Load
            </button>
          </form>
        </div>
      </div>

      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
        {isLoading ? (
          <div className="py-16 text-center text-sm text-[var(--fg-muted)]">
            Loading rating history...
          </div>
        ) : error ? (
          <div className="py-16 text-center text-sm text-rose-600">
            Could not load rating history for user #{activeUserId}.
          </div>
        ) : !history || history.length === 0 ? (
          <div className="py-16 text-center text-sm text-[var(--fg-muted)]">
            No rated contests recorded for user #{activeUserId} yet.
          </div>
        ) : (
          <div className="space-y-8">
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="contest_key" stroke="var(--fg-muted)" fontSize={12} />
                  <YAxis stroke="var(--fg-muted)" fontSize={12} domain={["auto", "auto"]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--surface)",
                      borderColor: "var(--border)",
                      color: "var(--fg)",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="rating_after"
                    name="Rating"
                    stroke="var(--accent)"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "var(--accent)", strokeWidth: 0 }}
                    activeDot={{ r: 6, fill: "var(--accent)" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border)] text-xs font-medium text-[var(--fg-muted)]">
                  <tr>
                    <th className="py-2 pr-4">Contest</th>
                    <th className="py-2 pr-4 text-right">Rank</th>
                    <th className="py-2 pr-4 text-right">Before</th>
                    <th className="py-2 pr-4 text-right">After</th>
                    <th className="py-2 text-right">Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] jl-nums">
                  {history.map((r) => {
                    const delta = r.rating_after - r.rating_before;
                    return (
                      <tr key={r.contest_key}>
                        <td className="py-2.5 pr-4 font-medium text-[var(--fg)]">
                          {r.contest_name ?? r.contest_key}
                        </td>
                        <td className="py-2.5 pr-4 text-right jl-mono text-xs">{r.rank ?? "—"}</td>
                        <td className="py-2.5 pr-4 text-right jl-mono text-xs">{r.rating_before}</td>
                        <td className="py-2.5 pr-4 text-right jl-mono text-xs font-semibold">
                          {r.rating_after}
                        </td>
                        <td
                          className={`py-2.5 text-right jl-mono text-xs font-semibold ${
                            delta >= 0 ? "text-emerald-700 dark:text-[#c9e36e]" : "text-rose-600"
                          }`}
                        >
                          {delta >= 0 ? `+${delta}` : delta}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
