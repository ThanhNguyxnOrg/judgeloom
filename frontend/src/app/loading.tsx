export default function Loading() {
  return (
    <div className="flex items-center justify-center py-24">
      <div className="flex items-center gap-2 text-sm text-[var(--fg-muted)]">
        <span className="h-2 w-2 rounded-full bg-[var(--accent)] animate-pulse" />
        Loading...
      </div>
    </div>
  );
}
