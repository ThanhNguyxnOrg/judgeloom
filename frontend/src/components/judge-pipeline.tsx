"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

interface Stage {
  key: string;
  label: string;
  owner: string;
  summary: string;
  detail: string;
}

const STAGES: Stage[] = [
  {
    key: "submit",
    label: "Submit",
    owner: "Django API",
    summary: "Source code is validated and leased as a JudgeJob.",
    detail: "Authenticated REST submission persists the source, records language and problem limits, and creates a time-bounded lease without ever executing untrusted code inside Django.",
  },
  {
    key: "package",
    label: "Package",
    owner: "Go Worker",
    summary: "Immutable SHA-256 test archive verified and cached.",
    detail: "The pull-based worker fetches the problem package over /api/v1/judge/, verifies per-file SHA-256 hashes from manifest.json, and reuses the local cache across rejudges.",
  },
  {
    key: "sandbox",
    label: "Sandbox",
    owner: "go-judge",
    summary: "Isolated execution under CPU, memory, and filesystem limits.",
    detail: "Each submission compiles and runs inside namespaces and cgroups for PY3, C, CPP17, CPP20, JAVA, GO, JS, or RUST. Testlib checkers and interactors judge every test case cleanly.",
  },
  {
    key: "verdict",
    label: "Verdict",
    owner: "Channels WS",
    summary: "Authoritative server scoring pushed live to the client.",
    detail: "Per-case metrics and points are scored by the control plane, persisted to PostgreSQL, invalidated from ranking caches, and streamed back over WebSocket in real time.",
  },
];

export function JudgePipeline() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [pinnedByUser, setPinnedByUser] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches || pinnedByUser) return;

    let rafId = 0;
    const update = () => {
      const el = sectionRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        const raw = (vh * 0.65 - rect.top) / Math.max(rect.height * 0.7, 1);
        const clamped = Math.min(1, Math.max(0, raw));
        const nextIdx = Math.min(STAGES.length - 1, Math.floor(clamped * STAGES.length));
        setActiveIndex(nextIdx);
      }
      rafId = 0;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [pinnedByUser]);

  const active = STAGES[activeIndex];

  return (
    <section
      ref={sectionRef}
      aria-label="How JudgeLoom judges a submission"
      className="border-y border-[var(--border)] py-12"
    >
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-2 lg:col-span-4">
          <h2 className="text-xl font-bold tracking-tight text-[var(--fg)]">
            How every submission is judged
          </h2>
          <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
            Scroll through the pipeline or pick any stage to see where trust boundaries sit.
          </p>
        </div>

        <div className="space-y-6 lg:col-span-8">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="tablist" aria-label="Judge pipeline stages">
            {STAGES.map((stage, idx) => {
              const isActive = idx === activeIndex;
              const isPast = idx < activeIndex;
              return (
                <button
                  key={stage.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setPinnedByUser(true);
                    setActiveIndex(idx);
                  }}
                  className={cn(
                    "relative rounded-md border px-3 py-3 text-left jl-press",
                    isActive
                      ? "border-[var(--accent)] bg-[var(--surface)] text-[var(--fg)]"
                      : isPast
                        ? "border-[var(--border)] bg-[var(--surface-subtle)]/70 text-[var(--fg)]"
                        : "border-[var(--border)] bg-transparent text-[var(--fg-muted)] hover:border-[var(--accent)]/50"
                  )}
                >
                  <span className="block text-[11px] font-medium text-[var(--accent)]">
                    {stage.owner}
                  </span>
                  <span className="mt-1 block text-sm font-semibold">{stage.label}</span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-2 block h-[2px] w-full origin-left bg-[var(--accent)] transition-transform duration-300",
                      isActive || isPast ? "scale-x-100" : "scale-x-0"
                    )}
                    style={{ transitionTimingFunction: "var(--ease-out)" }}
                  />
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-semibold text-[var(--fg)]">{active.summary}</h3>
              <span className="text-xs font-medium text-[var(--accent)]">{active.owner}</span>
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--fg-muted)]">
              {active.detail}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
