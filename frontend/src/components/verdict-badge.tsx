import { cn, verdictLabel, verdictTone } from "@/lib/cn";

export function VerdictBadge({
  result,
  status,
  className,
}: {
  result?: string | null;
  status?: string | null;
  className?: string;
}) {
  const label = verdictLabel(result, status);
  const isPending = !result && (status === "QU" || status === "P" || status === "G");
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide jl-mono",
        verdictTone(result),
        className
      )}
    >
      {isPending && (
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] animate-pulse" />
      )}
      {label}
    </span>
  );
}
