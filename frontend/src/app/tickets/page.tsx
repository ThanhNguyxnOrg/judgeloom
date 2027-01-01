"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import type { TicketItem } from "@/lib/types";
import { formatDate } from "@/lib/cn";

export default function TicketsPage() {
  const { accessToken } = useAuthStore();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const { data: tickets, isLoading } = useQuery({
    queryKey: ["tickets"],
    queryFn: () => apiFetch<TicketItem[]>("/api/tickets/"),
    enabled: Boolean(accessToken),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch<TicketItem>("/api/tickets/", {
        method: "POST",
        body: JSON.stringify({ title, body }),
      }),
    onSuccess: () => {
      setTitle("");
      setBody("");
      toast.success("Ticket created");
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    createMutation.mutate();
  };

  if (!accessToken) {
    return (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--fg-muted)]">
        <Link href="/auth/login" className="font-semibold text-[var(--accent)] hover:underline">
          Sign in
        </Link>{" "}
        to view and open support tickets.
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Support Tickets</h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Report judge issues, problem statement bugs, or contest clarifications.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-[var(--fg-muted)]">Loading tickets...</div>
          ) : !tickets || tickets.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--fg-muted)]">
              No tickets yet.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {tickets.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{t.title}</p>
                    <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                      #{t.id} · {formatDate(t.created_at)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 text-xs font-medium uppercase">
                    {t.status ?? "open"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 h-fit">
        <h2 className="text-base font-semibold">Open a ticket</h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Short title"
            className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm outline-none focus:border-[var(--accent)]"
          />
          <textarea
            required
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Describe the issue clearly..."
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-sm outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="h-9 w-full rounded-lg bg-[var(--accent)] text-sm font-semibold text-[var(--accent-fg)] jl-press"
          >
            {createMutation.isPending ? "Submitting..." : "Submit ticket"}
          </button>
        </form>
      </section>
    </div>
  );
}
