"use client";

import { useQuery } from "@tanstack/react-query";
import { Newspaper } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { BlogPostItem } from "@/lib/types";
import { formatDate } from "@/lib/cn";

export default function ContentPage() {
  const { data: posts, isLoading, error } = useQuery({
    queryKey: ["posts"],
    queryFn: () => apiFetch<BlogPostItem[]>("/api/content/posts", { auth: false }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Posts & Announcements</h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          Platform updates, contest editorials, and community articles.
        </p>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-sm text-[var(--fg-muted)]">Loading posts...</div>
      ) : error ? (
        <div className="py-12 text-center text-sm text-rose-600">Could not load posts.</div>
      ) : !posts || posts.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--fg-muted)]">
          No published posts yet.
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <article
              key={post.slug}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 jl-card-hover"
            >
              <div className="flex items-center gap-2 text-xs text-[var(--fg-muted)]">
                <Newspaper className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>{post.author_username ?? "JudgeLoom"}</span>
                <span>·</span>
                <span>{formatDate(post.created_at)}</span>
              </div>
              <h2 className="mt-2 text-lg font-semibold tracking-tight">{post.title}</h2>
              {post.summary && (
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
                  {post.summary}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
