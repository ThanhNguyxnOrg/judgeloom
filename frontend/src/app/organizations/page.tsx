"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Building2, Users } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import type { OrganizationItem } from "@/lib/types";

export default function OrganizationsPage() {
  const { accessToken } = useAuthStore();
  const { data: orgs, isLoading, error } = useQuery({
    queryKey: ["organizations"],
    queryFn: () => apiFetch<OrganizationItem[]>("/api/organizations/", { auth: false }),
  });

  const joinMutation = useMutation({
    mutationFn: (slug: string) =>
      apiFetch(`/api/organizations/${encodeURIComponent(slug)}/join`, { method: "POST" }),
    onSuccess: () => toast.success("Join request submitted"),
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Organizations</h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          Schools, clubs, and teams with scoped private problems and posts.
        </p>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-sm text-[var(--fg-muted)]">Loading...</div>
      ) : error ? (
        <div className="py-12 text-center text-sm text-rose-600">Could not load organizations.</div>
      ) : !orgs || orgs.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--fg-muted)]">
          No organizations created yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {orgs.map((org) => (
            <div
              key={org.slug}
              className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 jl-card-hover"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-[var(--accent)]" />
                  <h2 className="font-semibold text-[var(--fg)]">{org.name}</h2>
                </div>
                <p className="mt-1 jl-mono text-xs text-[var(--fg-muted)]">{org.slug}</p>
                {org.about && (
                  <p className="mt-3 line-clamp-3 text-sm text-[var(--fg-muted)]">{org.about}</p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3">
                <span className="inline-flex items-center gap-1 text-xs text-[var(--fg-muted)]">
                  <Users className="h-3.5 w-3.5" />
                  {org.member_count ?? 0} members
                </span>
                {accessToken && (
                  <button
                    type="button"
                    onClick={() => joinMutation.mutate(org.slug)}
                    className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-xs font-medium hover:border-[var(--accent)] jl-press"
                  >
                    Join
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
