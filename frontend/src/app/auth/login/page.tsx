"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import type { TokenResponse, UserProfile } from "@/lib/types";

export default function LoginPage() {
  const router = useRouter();
  const { setTokens, setUser } = useAuthStore();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const tokens = await apiFetch<TokenResponse>("/api/accounts/login", {
        method: "POST",
        auth: false,
        body: JSON.stringify({ username, password }),
      });
      setTokens(tokens.access_token, tokens.refresh_token);
      const profile = await apiFetch<UserProfile>("/api/accounts/me");
      setUser(profile);
      toast.success(`Welcome back, ${profile.username}`);
      router.push("/problems");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8">
        <h1 className="text-xl font-bold tracking-tight">Sign in to JudgeLoom</h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          Use your account credentials to submit solutions and join contests.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="username" className="text-xs font-semibold text-[var(--fg-muted)]">
              Username
            </label>
            <input
              id="username"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="text-xs font-semibold text-[var(--fg-muted)]">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-10 w-full rounded-lg bg-[var(--accent)] text-sm font-semibold text-[var(--accent-fg)] hover:opacity-92 disabled:opacity-50 jl-press"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[var(--fg-muted)]">
          No account yet?{" "}
          <Link href="/auth/register" className="font-semibold text-[var(--accent)] hover:underline">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
