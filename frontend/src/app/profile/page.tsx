"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { KeyRound, User } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import type { UserProfile, UserStats } from "@/lib/types";

export default function ProfilePage() {
  const { accessToken, user } = useAuthStore();
  const [apiToken, setApiToken] = useState<string | null>(null);

  const { data: profile } = useQuery({
    queryKey: ["me"],
    queryFn: () => apiFetch<UserProfile>("/api/accounts/me"),
    enabled: Boolean(accessToken),
  });

  const { data: stats } = useQuery({
    queryKey: ["user-stats", user?.username],
    queryFn: () => apiFetch<UserStats>(`/api/accounts/${encodeURIComponent(user!.username)}/stats`),
    enabled: Boolean(user?.username),
  });

  const tokenMutation = useMutation({
    mutationFn: () => apiFetch<{ token: string }>("/api/accounts/me/api-token", { method: "POST" }),
    onSuccess: (res) => {
      setApiToken(res.token);
      toast.success("Generated new API token");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (!accessToken) {
    return (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--fg-muted)]">
        <Link href="/auth/login" className="font-semibold text-[var(--accent)] hover:underline">
          Sign in
        </Link>{" "}
        to view your profile.
      </div>
    );
  }

  const current = profile ?? user;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent)]/15 text-[var(--accent)]">
            <User className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold">{current?.username}</h1>
            <p className="text-sm text-[var(--fg-muted)]">{current?.email}</p>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            { label: "Rating", value: current?.rating ?? stats?.rating ?? 1200 },
            { label: "Max rating", value: current?.max_rating ?? stats?.max_rating ?? 1200 },
            { label: "Solved", value: stats?.solved_count ?? 0 },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4"
            >
              <p className="text-xs uppercase tracking-wider text-[var(--fg-muted)]">{stat.label}</p>
              <p className="mt-1 text-2xl font-bold jl-mono">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <KeyRound className="h-4 w-4 text-[var(--accent)]" />
              Personal API Token
            </h2>
            <p className="mt-1 text-xs text-[var(--fg-muted)]">
              Use this token for CLI tooling or automated API integrations.
            </p>
          </div>
          <button
            type="button"
            onClick={() => tokenMutation.mutate()}
            disabled={tokenMutation.isPending}
            className="h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium hover:border-[var(--accent)] jl-press"
          >
            Generate token
          </button>
        </div>
        {apiToken && (
          <pre className="jl-mono mt-4 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-xs">
            {apiToken}
          </pre>
        )}
      </section>
    </div>
  );
}
