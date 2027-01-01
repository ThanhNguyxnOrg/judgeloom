"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft, Clock, HardDrive, Play, Send } from "lucide-react";
import { toast } from "sonner";
import { apiFetch, buildWsUrl } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import type { LanguageItem, ProblemDetail, SubmissionItem } from "@/lib/types";
import { formatMemoryKb, formatTimeMs } from "@/lib/cn";
import { VerdictBadge } from "@/components/verdict-badge";

const STARTER_CODE: Record<string, string> = {
  PY3: "import sys\n\ndef solve():\n    data = sys.stdin.read().strip()\n    print(data)\n\nif __name__ == '__main__':\n    solve()\n",
  C: "#include <stdio.h>\n\nint main(void) {\n    return 0;\n}\n",
  CPP17: "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    return 0;\n}\n",
  CPP20: "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    return 0;\n}\n",
  JAVA: "import java.io.*;\nimport java.util.*;\n\npublic class Main {\n    public static void main(String[] args) throws Exception {\n        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));\n        System.out.println(br.readLine());\n    }\n}\n",
  GO: "package main\n\nimport (\n\t\"bufio\"\n\t\"fmt\"\n\t\"os\"\n)\n\nfunc main() {\n\tin := bufio.NewReader(os.Stdin)\n\t_ = in\n\tfmt.Println()\n}\n",
  JS: "'use strict';\nconst fs = require('fs');\nconst input = fs.readFileSync(0, 'utf8').trim();\nconsole.log(input);\n",
  RUST: "use std::io::{self, Read};\n\nfn main() {\n    let mut input = String::new();\n    io::stdin().read_to_string(&mut input).unwrap();\n    println!(\"{}\", input.trim());\n}\n",
};

const DEFAULT_LANGUAGES: LanguageItem[] = [
  { key: "CPP20", name: "C++20 (GCC)" },
  { key: "CPP17", name: "C++17 (GCC)" },
  { key: "PY3", name: "Python 3" },
  { key: "C", name: "C (GCC)" },
  { key: "JAVA", name: "Java (OpenJDK 21)" },
  { key: "GO", name: "Go" },
  { key: "JS", name: "JavaScript (Node.js)" },
  { key: "RUST", name: "Rust" },
];

export default function ProblemDetailPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const code = decodeURIComponent(params.code);
  const { accessToken } = useAuthStore();

  const [lang, setLang] = useState("CPP20");
  const [source, setSource] = useState(STARTER_CODE.CPP20);
  const [stdin, setStdin] = useState("");
  const [lastSubmission, setLastSubmission] = useState<SubmissionItem | null>(null);

  const { data: problem, isLoading, error } = useQuery({
    queryKey: ["problem", code],
    queryFn: () => apiFetch<ProblemDetail>(`/api/problems/${encodeURIComponent(code)}`),
  });

  const { data: languages } = useQuery({
    queryKey: ["languages"],
    queryFn: () => apiFetch<LanguageItem[]>("/api/judge/languages", { auth: false }),
  });

  const availableLanguages = languages && languages.length > 0 ? languages : DEFAULT_LANGUAGES;

  // Live verdict WebSocket stream for the most recent submission
  useEffect(() => {
    if (!lastSubmission?.id || lastSubmission.result) return;
    const url = buildWsUrl(`/ws/submissions/${lastSubmission.id}/`);
    if (!url) return;
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(url);
      ws.onmessage = (evt) => {
        try {
          const payload = JSON.parse(evt.data);
          setLastSubmission((prev) =>
            prev
              ? {
                  ...prev,
                  status: payload.status ?? prev.status,
                  result: payload.result ?? prev.result,
                  points: payload.points ?? prev.points,
                  time: payload.time ?? prev.time,
                  memory: payload.memory ?? prev.memory,
                }
              : prev
          );
        } catch {
          // ignore malformed event
        }
      };
    } catch {
      // ignore if ws unavailable
    }
    return () => {
      ws?.close();
    };
  }, [lastSubmission?.id, lastSubmission?.result]);

  const submitMutation = useMutation({
    mutationFn: () =>
      apiFetch<SubmissionItem>("/api/submissions/", {
        method: "POST",
        body: JSON.stringify({
          problem_code: code,
          language_key: lang,
          source_code: source,
        }),
      }),
    onSuccess: (sub) => {
      setLastSubmission(sub);
      toast.success(`Submission #${sub.id} queued`);
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  const runMutation = useMutation({
    mutationFn: () =>
      apiFetch<SubmissionItem>("/api/submissions/run", {
        method: "POST",
        body: JSON.stringify({
          problem_code: code,
          language_key: lang,
          source_code: source,
          custom_input: stdin,
        }),
      }),
    onSuccess: (sub) => {
      setLastSubmission(sub);
      toast.success(`Custom run #${sub.id} queued`);
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  const handleLanguageChange = (next: string) => {
    const prevStarter = STARTER_CODE[lang];
    setLang(next);
    if (!source.trim() || source === prevStarter) {
      setSource(STARTER_CODE[next] ?? "");
    }
  };

  if (isLoading) {
    return <div className="py-16 text-center text-sm text-[var(--fg-muted)]">Loading problem...</div>;
  }

  if (error || !problem) {
    return (
      <div className="space-y-3 py-16 text-center">
        <p className="text-sm text-rose-600">Problem not found or requires authentication.</p>
        <Link href="/problems" className="text-sm font-medium text-[var(--accent)] hover:underline">
          ← Back to problemset
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/problems"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] jl-press"
            aria-label="Back to problems"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="jl-mono text-xs text-[var(--accent)]">{problem.code}</span>
              <h1 className="text-xl font-bold tracking-tight">{problem.name}</h1>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-[var(--fg-muted)] jl-mono">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatTimeMs(problem.time_limit)}
              </span>
              <span className="inline-flex items-center gap-1">
                <HardDrive className="h-3 w-3" />
                {formatMemoryKb(problem.memory_limit)}
              </span>
              {problem.points != null && <span>{problem.points} pts</span>}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Statement pane */}
        <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="jl-prose">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {problem.description || "No statement provided."}
            </ReactMarkdown>

            {problem.input_format && (
              <>
                <h2>Input</h2>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{problem.input_format}</ReactMarkdown>
              </>
            )}
            {problem.output_format && (
              <>
                <h2>Output</h2>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{problem.output_format}</ReactMarkdown>
              </>
            )}
            {problem.constraints && (
              <>
                <h2>Constraints</h2>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{problem.constraints}</ReactMarkdown>
              </>
            )}
            {(problem.sample_input || problem.sample_output) && (
              <>
                <h2>Sample</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <div className="mb-1 text-xs font-semibold uppercase text-[var(--fg-muted)]">
                      Input
                    </div>
                    <pre className="jl-mono text-xs">{problem.sample_input ?? ""}</pre>
                  </div>
                  <div>
                    <div className="mb-1 text-xs font-semibold uppercase text-[var(--fg-muted)]">
                      Output
                    </div>
                    <pre className="jl-mono text-xs">{problem.sample_output ?? ""}</pre>
                  </div>
                </div>
              </>
            )}
          </div>
        </article>

        {/* Editor pane */}
        <section className="flex flex-col gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              value={lang}
              onChange={(e) => handleLanguageChange(e.target.value)}
              aria-label="Language"
              className="h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-medium text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            >
              {availableLanguages.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.name} ({item.key})
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!accessToken || runMutation.isPending}
                onClick={() => runMutation.mutate()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-medium text-[var(--fg)] hover:border-[var(--accent)] disabled:opacity-50 jl-press"
              >
                <Play className="h-3.5 w-3.5" />
                Run
              </button>
              <button
                type="button"
                disabled={!accessToken || submitMutation.isPending}
                onClick={() => {
                  if (!accessToken) {
                    router.push("/auth/login");
                    return;
                  }
                  submitMutation.mutate();
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-fg)] hover:opacity-92 disabled:opacity-50 jl-press"
              >
                <Send className="h-3.5 w-3.5" />
                Submit
              </button>
            </div>
          </div>

          {!accessToken && (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--fg-muted)]">
              <Link href="/auth/login" className="font-semibold text-[var(--accent)] hover:underline">
                Sign in
              </Link>{" "}
              to submit solutions or run custom test input.
            </div>
          )}

          <textarea
            value={source}
            onChange={(e) => setSource(e.target.value)}
            spellCheck={false}
            aria-label="Source code editor"
            className="jl-mono min-h-[360px] w-full flex-1 resize-y rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 text-[13px] leading-6 text-[var(--fg)] outline-none focus:border-[var(--accent)]"
          />

          <div className="space-y-1.5">
            <label htmlFor="custom-stdin" className="text-xs font-semibold text-[var(--fg-muted)]">
              Custom stdin (for Run)
            </label>
            <textarea
              id="custom-stdin"
              value={stdin}
              onChange={(e) => setStdin(e.target.value)}
              rows={3}
              spellCheck={false}
              placeholder="Optional input passed to stdin..."
              className="jl-mono w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          {lastSubmission && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-sm">
              <div className="flex items-center gap-3">
                <VerdictBadge result={lastSubmission.result} status={lastSubmission.status} />
                <span className="text-xs text-[var(--fg-muted)] jl-mono">
                  #{lastSubmission.id}
                </span>
                {lastSubmission.points != null && (
                  <span className="text-xs font-medium jl-mono">
                    {lastSubmission.points} pts
                  </span>
                )}
              </div>
              <Link
                href={`/submissions/${lastSubmission.id}`}
                className="text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                Open details →
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
