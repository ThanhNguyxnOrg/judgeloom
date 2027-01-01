"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Server, ShieldAlert, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import type { JudgeItem, JudgeMetrics } from "@/lib/types";
import { formatDate } from "@/lib/cn";

export default function JudgeAdminPage() {
  const { user, accessToken } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: metrics } = useQuery({
    queryKey: ["judge-metrics"],
    queryFn: () => apiFetch<JudgeMetrics>("/api/judge/metrics"),
    enabled: Boolean(accessToken && user?.is_staff),
    refetchInterval: 10_000,
  });

  const { data: judges, isLoading } = useQuery({
    queryKey: ["judges"],
    queryFn: () => apiFetch<JudgeItem[]>("/api/judge/judges"),
    enabled: Boolean(accessToken && user?.is_staff),
    refetchInterval: 10_000,
  });

  const toggleBlock = useMutation({
    mutationFn: ({ name, block }: { name: string; block: boolean }) =>
      apiFetch(`/api/judge/judges/${encodeURIComponent(name)}/${block ? "block" : "unblock"}`, {
        method: "POST",
      }),
    onSuccess: () => {
      toast.success("Worker status updated");
      queryClient.invalidateQueries({ queryKey: ["judges"] });
      queryClient.invalidateQueries({ queryKey: ["judge-metrics"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (!accessToken || !user?.is_staff) {
    return (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--fg-muted)]">
        Staff permissions are required to view judge worker administration.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Judge Administration</h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          Monitor connected Go judge workers, queue depth, and block misbehaving nodes.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Online workers", value: metrics?.online_judges ?? "—" },
          { label: "Total workers", value: metrics?.total_judges ?? "—" },
          { label: "Queued jobs", value: metrics?.queued_jobs ?? "—" },
          { label: "Running jobs", value: metrics?.running_jobs ?? "—" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <p className="text-xs uppercase tracking-wider text-[var(--fg-muted)]">{item.label}</p>
            <p className="mt-1 text-2xl font-bold jl-mono">{String(item.value)}</p>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/70 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
            <tr>
              <th className="px-4 py-3">Worker</th>
              <th className="px-4 py-3">State</th>
              <th className="px-4 py-3">Last heartbeat</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {isLoading ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-[var(--fg-muted)]">
                  Loading workers...
                </td>
              </tr>
            ) : !judges || judges.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-[var(--fg-muted)]">
                  No workers registered yet.
                </td>
              </tr>
            ) : (
              judges.map((j) => (
                <tr key={j.name}>
                  <td className="px-4 py-3 font-medium">
                    <span className="inline-flex items-center gap-2 jl-mono text-xs">
                      <Server className="h-3.5 w-3.5 text-[var(--accent)]" />
                      {j.name}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {j.is_blocked ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600">
                        <ShieldAlert className="h-3.5 w-3.5" /> Blocked
                      </span>
                    ) : j.is_online ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-[#c9e36e]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Online
                      </span>
                    ) : (
                      <span className="text-xs text-[var(--fg-muted)]">Offline</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--fg-muted)]">
                    {formatDate(j.last_heartbeat)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleBlock.mutate({ name: j.name, block: !j.is_blocked })}
                      className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-xs font-medium hover:border-[var(--accent)] jl-press"
                    >
                      {j.is_blocked ? "Unblock" : "Block"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
