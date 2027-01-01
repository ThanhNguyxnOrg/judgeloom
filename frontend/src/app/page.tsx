"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import type { BlogPostItem, ContestItem, ProblemListItem } from "@/lib/types";
import { formatDate } from "@/lib/cn";

const RUNTIMES = [
  "PY3",
  "C",
  "CPP17",
  "CPP20",
  "JAVA",
  "GO",
  "JS",
  "RUST",
];

function contestPhase(startIso: string, endIso: string): string {
  const now = Date.now();
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (now < start) return "Upcoming";
  if (now <= end) return "Live";
  return "Finished";
}

export default function HomePage() {
  const { data: problemsData } = useQuery({
    queryKey: ["home-problems"],
    queryFn: () =>
      apiFetch<ProblemListItem[] | { results?: ProblemListItem[]; items?: ProblemListItem[] }>(
        "/api/problems/?page_size=8",
        { auth: false }
      ),
  });

  const { data: contests } = useQuery({
    queryKey: ["home-contests"],
    queryFn: () => apiFetch<ContestItem[]>("/api/contests/", { auth: false }),
  });

  const { data: posts } = useQuery({
    queryKey: ["home-posts"],
    queryFn: () => apiFetch<BlogPostItem[]>("/api/content/posts", { auth: false }),
  });

  const problems = Array.isArray(problemsData)
    ? problemsData.slice(0, 8)
    : (problemsData?.results ?? problemsData?.items ?? []).slice(0, 8);

  const visibleContests = (contests ?? []).slice(0, 5);
  const visiblePosts = (posts ?? []).slice(0, 3);

  return (
    <div className="space-y-12">
      {/* Direct editorial masthead — no card wrapper, no eyebrow, no decorative dot */}
      <section className="flex flex-col justify-between gap-6 border-b border-[var(--border)] pb-8 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--fg)] sm:text-[2.75rem] sm:leading-[1.08] [overflow-wrap:break-word]">
            Practice problems and run real contests.
          </h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-[var(--fg-muted)]">
            Every submission executes inside an isolated go-judge sandbox with SHA-256 packages
            and authoritative server scoring.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-3">
          <Link
            href="/problems"
            className="inline-flex h-10 items-center rounded-md bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-fg)] hover:opacity-92 jl-press"
          >
            Open problemset
          </Link>
          <Link
            href="/contests"
            className="inline-flex h-10 items-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-medium text-[var(--fg)] jl-card-hover jl-press"
          >
            View contests
          </Link>
        </div>
      </section>

      {/* Primary workbench: Problem index + Contest schedule */}
      <section className="grid gap-10 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <div className="flex items-baseline justify-between border-b border-[var(--border)] pb-2">
            <h2 className="text-base font-semibold text-[var(--fg)]">Recent problems</h2>
            <Link
              href="/problems"
              className="text-sm font-medium text-[var(--accent)] hover:underline"
            >
              All problems
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] text-xs font-medium text-[var(--fg-muted)]">
                <tr>
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Title</th>
                  <th className="py-2 pr-4">Level</th>
                  <th className="py-2 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {problems.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-sm text-[var(--fg-muted)]">
                      No public problems loaded yet.
                    </td>
                  </tr>
                ) : (
                  problems.map((p) => (
                    <tr key={p.code} className="hover:bg-[var(--surface-subtle)]/55">
                      <td className="whitespace-nowrap py-2.5 pr-4 jl-mono text-xs text-[var(--accent)]">
                        <Link href={`/problems/${encodeURIComponent(p.code)}`}>{p.code}</Link>
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-[var(--fg)]">
                        <Link
                          href={`/problems/${encodeURIComponent(p.code)}`}
                          className="hover:text-[var(--accent)]"
                        >
                          {p.name}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-4 text-xs capitalize text-[var(--fg-muted)]">
                        {p.difficulty ?? "—"}
                      </td>
                      <td className="whitespace-nowrap py-2.5 text-right jl-mono text-xs text-[var(--fg-muted)]">
                        {p.points ?? "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-8 lg:col-span-5">
          <div className="space-y-3">
            <div className="flex items-baseline justify-between border-b border-[var(--border)] pb-2">
              <h2 className="text-base font-semibold text-[var(--fg)]">Contests</h2>
              <Link
                href="/contests"
                className="text-sm font-medium text-[var(--accent)] hover:underline"
              >
                All contests
              </Link>
            </div>

            {visibleContests.length === 0 ? (
              <p className="py-4 text-sm text-[var(--fg-muted)]">No visible contests yet.</p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {visibleContests.map((c) => {
                  const phase = contestPhase(c.start_time, c.end_time);
                  return (
                    <li key={c.key} className="py-3">
                      <Link
                        href={`/contests/${encodeURIComponent(c.key)}`}
                        className="group flex items-baseline justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <span className="block truncate text-sm font-medium text-[var(--fg)] group-hover:text-[var(--accent)]">
                            {c.name}
                          </span>
                          <span className="mt-0.5 block text-xs text-[var(--fg-muted)] jl-nums">
                            {formatDate(c.start_time)} to {formatDate(c.end_time)}
                          </span>
                        </div>
                        <span
                          className={
                            phase === "Live"
                              ? "shrink-0 text-xs font-semibold text-[var(--accent)]"
                              : "shrink-0 text-xs text-[var(--fg-muted)]"
                          }
                        >
                          {phase}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {visiblePosts.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-baseline justify-between border-b border-[var(--border)] pb-2">
                <h2 className="text-base font-semibold text-[var(--fg)]">Notes and editorials</h2>
                <Link
                  href="/content"
                  className="text-sm font-medium text-[var(--accent)] hover:underline"
                >
                  All posts
                </Link>
              </div>
              <ul className="divide-y divide-[var(--border)]">
                {visiblePosts.map((post) => (
                  <li key={post.slug} className="py-2.5">
                    <Link
                      href="/content"
                      className="block text-sm font-medium text-[var(--fg)] hover:text-[var(--accent)]"
                    >
                      {post.title}
                    </Link>
                    {post.summary && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-[var(--fg-muted)]">
                        {post.summary}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Quiet runtime strip */}
      <section className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--fg-muted)]">
        <span className="font-medium text-[var(--fg)]">Worker language profiles</span>
        <div className="flex flex-wrap gap-x-4 gap-y-1 jl-mono">
          {RUNTIMES.map((key) => (
            <span key={key}>{key}</span>
          ))}
        </div>
      </section>
    </div>
  );
}
