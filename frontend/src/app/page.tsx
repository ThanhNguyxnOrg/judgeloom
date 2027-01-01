"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import type { BlogPostItem, ContestItem, ProblemListItem } from "@/lib/types";
import { formatDate } from "@/lib/cn";
import { ScrollProgress } from "@/components/scroll-progress";
import { JudgePipeline } from "@/components/judge-pipeline";

const RUNTIMES = [
  { key: "PY3", compiler: "python3" },
  { key: "C", compiler: "gcc -std=c11 -O2" },
  { key: "CPP17", compiler: "g++ -std=c++17 -O2" },
  { key: "CPP20", compiler: "g++ -std=c++20 -O2" },
  { key: "JAVA", compiler: "openjdk 21" },
  { key: "GO", compiler: "go build" },
  { key: "JS", compiler: "node" },
  { key: "RUST", compiler: "rustc -O" },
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
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    let rafId = 0;
    const update = () => {
      setScrollY(Math.min(window.scrollY, 600));
      rafId = 0;
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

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
    <div className="space-y-14">
      <ScrollProgress />

      {/* Act 1: Dimensional layered hero with independent parallax planes */}
      <section className="relative overflow-x-clip pb-6 pt-2 sm:pt-4">
        {/* Background plane: oversized double-O brand loops moving slower */}
        <svg
          aria-hidden="true"
          viewBox="0 0 420 220"
          fill="none"
          className="pointer-events-none absolute -right-12 -top-6 hidden h-64 w-auto text-[var(--accent)] opacity-[0.09] dark:opacity-[0.14] lg:block"
          style={{ transform: `translate3d(0, ${scrollY * 0.16}px, 0)` }}
        >
          <circle cx="145" cy="110" r="82" stroke="currentColor" strokeWidth="26" />
          <circle cx="275" cy="110" r="82" stroke="currentColor" strokeWidth="26" />
        </svg>

        {/* Foreground plane: direct editorial masthead */}
        <div
          className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end"
          style={{ transform: `translate3d(0, ${scrollY * -0.05}px, 0)` }}
        >
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight text-[var(--fg)] sm:text-5xl sm:leading-[1.06] [overflow-wrap:break-word]">
              Practice problems and run real contests.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--fg-muted)]">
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
        </div>
      </section>

      {/* Act 2: Signature move — scroll-scrubbed judge pipeline */}
      <JudgePipeline />

      {/* Act 3 & 4: Hairline-ruled live workbench (Problems + Contests + Editorials) */}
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

      {/* Act 5: Grounded resolution close — all 8 worker runtimes */}
      <section className="space-y-4 border-t border-[var(--border)] pt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-[var(--fg)]">Supported runtimes</h2>
          <Link
            href="/problems"
            className="text-sm font-medium text-[var(--accent)] hover:underline"
          >
            Start solving
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {RUNTIMES.map((rt) => (
            <div
              key={rt.key}
              className="flex items-baseline justify-between border-b border-[var(--border)] py-2 text-xs"
            >
              <span className="jl-mono font-semibold text-[var(--fg)]">{rt.key}</span>
              <span className="jl-mono text-[var(--fg-muted)]">{rt.compiler}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
