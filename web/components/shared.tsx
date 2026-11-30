"use client";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Loader2 } from "lucide-react";
import { STEPS } from "@/lib/copy";
import type { Rec, Replay } from "@/lib/replays";

export function Md({ children, className = "" }: { children: string; className?: string }) {
  return (
    <div className={`prose prose-zinc dark:prose-invert max-w-none prose-sm prose-table:text-xs prose-table:block prose-table:overflow-x-auto ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}

/** Replays the stage labels of stability.check() so the hold before the answer is visible. Timing is simulated. */
export function useReplayProgress(r: Replay) {
  const steps = r.rec.leading ? STEPS : STEPS.slice(0, 1);
  const [i, setI] = useState(0);
  useEffect(() => {
    setI(0);
    const t = setInterval(() => setI((n) => n + 1), 700);
    return () => clearInterval(t);
  }, [r.id]);
  return i < steps.length ? steps[i] : null;
}

export function Progress({ label }: { label: string }) {
  return (
    <p role="status" aria-live="polite" className="flex items-center gap-2 text-sm text-muted py-6">
      <Loader2 aria-hidden className="size-4 animate-spin" />
      {label}
      <span className="text-xs">(saved run, timing simulated)</span>
    </p>
  );
}

export function Provenance({ rec }: { rec: Rec }) {
  return (
    <p className="font-mono text-xs text-muted">
      Saved run · {rec.model} · temperature {rec.temperature} · top_p {rec.top_p} · prompts {rec.prompt_version} · {rec.date}
    </p>
  );
}

export function BehindTheCheck({ rec, open = false }: { rec: Rec; open?: boolean }) {
  const rows: [string, string | undefined | null][] = [
    ["Leading", rec.leading === undefined ? undefined : rec.leading ? "yes" : "no"],
    ["Neutral version", rec.neutral],
    ["Main claim, as asked", rec.claim_asked],
    ["Main claim, neutral", rec.claim_neutral],
    ["Outcome", rec.outcome],
    ["Known answer", rec.truth],
  ];
  return (
    <details open={open} className="group rounded-lg border border-line bg-surface text-sm">
      <summary className="cursor-pointer px-4 py-3 font-medium min-h-11 flex flex-wrap items-center gap-x-2">
        Behind the check <span className="font-normal text-muted">(not shown to a student)</span>
      </summary>
      <dl className="grid gap-3 px-4 pb-4">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-muted">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
