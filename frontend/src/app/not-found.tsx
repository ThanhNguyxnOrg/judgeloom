import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center justify-center py-24 text-center">
      <p className="jl-mono text-sm font-semibold text-[var(--accent)]">404</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-2 text-sm text-[var(--fg-muted)]">
        The page you requested does not exist or has been moved.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] jl-press"
      >
        Back to home
      </Link>
    </div>
  );
}
