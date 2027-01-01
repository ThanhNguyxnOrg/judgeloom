import { cn } from "@/lib/cn";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center shrink-0", className)}>
      <img
        src="/logo.svg"
        alt="JudgeLoom"
        width={120}
        height={28}
        className="h-7 w-auto dark:hidden"
      />
      <img
        src="/logo-dark.svg"
        alt="JudgeLoom"
        width={120}
        height={28}
        className="hidden h-7 w-auto dark:block"
      />
    </span>
  );
}
