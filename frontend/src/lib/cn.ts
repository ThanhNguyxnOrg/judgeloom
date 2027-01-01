import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatTimeMs(seconds?: number | null): string {
  if (seconds == null) return "—";
  if (seconds < 1) return `${Math.round(seconds * 1000)} ms`;
  return `${seconds.toFixed(2)} s`;
}

export function formatMemoryKb(kb?: number | null): string {
  if (kb == null) return "—";
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${Math.round(kb)} KB`;
}

export function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function verdictTone(result?: string | null): string {
  switch ((result ?? "").toUpperCase()) {
    case "AC":
      return "bg-[#c9e36e]/35 text-[#182b35] border-[#9ab83b]/60 dark:bg-[#c9e36e]/20 dark:text-[#d9f08a] dark:border-[#c9e36e]/40";
    case "WA":
      return "bg-rose-500/12 text-rose-800 border-rose-500/35 dark:bg-rose-500/18 dark:text-rose-200 dark:border-rose-400/35";
    case "TLE":
    case "MLE":
    case "OLE":
      return "bg-amber-500/12 text-amber-900 border-amber-500/35 dark:bg-amber-500/18 dark:text-amber-200 dark:border-amber-400/35";
    case "RTE":
    case "CE":
    case "IE":
      return "bg-orange-500/12 text-orange-900 border-orange-500/35 dark:bg-orange-500/18 dark:text-orange-200 dark:border-orange-400/35";
    default:
      return "bg-[var(--surface-subtle)] text-[var(--fg-muted)] border-[var(--border)]";
  }
}

export function verdictLabel(result?: string | null, status?: string | null): string {
  if (result) return result.toUpperCase();
  if (!status) return "QUEUED";
  const map: Record<string, string> = {
    QU: "QUEUED",
    P: "PENDING",
    G: "JUDGING",
    CM: "DONE",
    CE: "CE",
    IE: "IE",
  };
  return map[status] ?? status;
}
