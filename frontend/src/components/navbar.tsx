"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Menu, Moon, Sun, X, LogOut, User as UserIcon, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { BrandMark } from "./brand-mark";
import { useAuthStore } from "@/lib/auth-store";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/cn";
import { toast } from "sonner";

const NAV_LINKS = [
  { href: "/problems", label: "Problems" },
  { href: "/contests", label: "Contests" },
  { href: "/submissions", label: "Submissions" },
  { href: "/ratings", label: "Ratings" },
  { href: "/organizations", label: "Orgs" },
  { href: "/content", label: "Posts" },
  { href: "/tickets", label: "Tickets" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { user, accessToken, clear } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => setMounted(true), []);

  const handleLogout = async () => {
    try {
      await apiFetch("/api/accounts/logout", { method: "POST" });
    } catch {
      // clear local state regardless
    }
    clear();
    toast.success("Signed out");
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center jl-press"
            aria-label="JudgeLoom home"
          >
            <BrandMark />
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm font-medium jl-press",
                    active
                      ? "bg-[var(--surface-subtle)] text-[var(--fg)]"
                      : "text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)]/70 hover:text-[var(--fg)]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            {user?.is_staff && (
              <Link
                href="/admin/judge"
                className={cn(
                  "inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm font-medium jl-press",
                  pathname.startsWith("/admin")
                    ? "bg-[var(--accent)]/15 text-[var(--accent)]"
                    : "text-[var(--fg-muted)] hover:text-[var(--accent)]"
                )}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Judge
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Toggle theme"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] jl-press"
          >
            {mounted ? (
              resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />
            ) : (
              <span className="h-4 w-4" />
            )}
          </button>

          {accessToken && user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/profile"
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-medium text-[var(--fg)] hover:border-[var(--accent)] jl-press"
              >
                <UserIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
                {user.username}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-rose-600 jl-press"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden shrink-0 items-center gap-2 sm:flex">
              <Link
                href="/auth/login"
                className="whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] jl-press"
              >
                Sign in
              </Link>
              <Link
                href="/auth/register"
                className="whitespace-nowrap rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-semibold text-[var(--accent-fg)] hover:opacity-92 jl-press"
              >
                Sign up
              </Link>
            </div>
          )}

          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] lg:hidden jl-press"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--bg)] px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium text-[var(--fg)] hover:bg-[var(--surface-subtle)]"
              >
                {item.label}
              </Link>
            ))}
            {user?.is_staff && (
              <Link
                href="/admin/judge"
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium text-[var(--accent)] hover:bg-[var(--surface-subtle)]"
              >
                Judge Admin
              </Link>
            )}
            <div className="mt-2 flex gap-2 border-t border-[var(--border)] pt-2">
              {accessToken && user ? (
                <>
                  <Link
                    href="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-md border border-[var(--border)] px-3 py-2 text-center text-sm font-medium"
                  >
                    {user.username}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      handleLogout();
                    }}
                    className="rounded-md border border-[var(--border)] px-3 py-2 text-sm font-medium text-rose-600"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/auth/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-md border border-[var(--border)] px-3 py-2 text-center text-sm font-medium"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/auth/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-md bg-[var(--accent)] px-3 py-2 text-center text-sm font-semibold text-[var(--accent-fg)]"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
