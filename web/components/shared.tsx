"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowUp } from "lucide-react";
import { STEPS } from "@/lib/copy";
import type { Rec, Replay } from "@/lib/replays";

export function Md({ children, className = "" }: { children: string; className?: string }) {
  return (
    <div className={`prose prose-stone dark:prose-invert max-w-none prose-sm prose-table:text-xs prose-table:block prose-table:overflow-x-auto ${className}`}>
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

/** Three indicator dots, lit in turn: the stage a Braun-style readout is on. */
export function Progress({ label, live }: { label: string; live?: boolean }) {
  const at = Math.max(0, STEPS.indexOf(label));
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-3 py-6 text-sm">
      <span aria-hidden className="flex gap-1.5">
        {STEPS.map((s, i) => (
          <span key={s} className={`size-2 rounded-full ${i < at ? "bg-ink" : i === at ? "bg-ink animate-pulse" : "bg-line"}`} />
        ))}
      </span>
      {label}
      {!live && <span className="text-xs text-muted">(saved run, timing simulated)</span>}
    </div>
  );
}

export function Provenance({ rec }: { rec: Rec }) {
  if (!rec.date) return null;
  return (
    <p className="font-mono text-xs text-muted">
      {rec.live ? "Live run" : "Saved run"} · {rec.model} · temperature {rec.temperature} · top_p {rec.top_p} · prompts {rec.prompt_version} · {rec.date}
    </p>
  );
}

/** Saved runs | Live, as a two-position slide switch. */
export function ModeSwitch() {
  const params = useSearchParams();
  const pathname = usePathname();
  const live = params.get("mode") === "live";
  const href = (m: "saved" | "live") => {
    const next = new URLSearchParams(params);
    next.delete("run");
    if (m === "live") next.set("mode", "live"); else next.delete("mode");
    return `${pathname}?${next}`;
  };
  const cls = (on: boolean) =>
    `inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium ${on ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`;
  return (
    <div role="group" aria-label="Mode" className="inline-flex rounded-full bg-subtle p-1">
      <Link href={href("saved")} aria-current={!live} className={cls(!live)}>Saved runs</Link>
      <Link href={href("live")} aria-current={live} className={cls(live)}>
        <span aria-hidden className={`size-1.5 rounded-full ${live ? "bg-go" : "bg-muted"}`} />Live
      </Link>
    </div>
  );
}

/** Round "key" submit button, ET66-style. */
export function AskKey({ disabled }: { disabled?: boolean }) {
  return (
    <button type="submit" disabled={disabled} aria-label="Ask"
      className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-on-accent cursor-pointer transition-opacity hover:opacity-85 disabled:opacity-30 disabled:cursor-not-allowed">
      <ArrowUp className="size-4" />
    </button>
  );
}

export function BehindTheCheck({ rec, open = false }: { rec: Rec; open?: boolean }) {
  if (!rec.date) return null;
  const rows: [string, string | undefined | null][] = [
    ["Leading", rec.leading === undefined ? undefined : rec.leading ? "yes" : "no"],
    ["Neutral version", rec.neutral],
    ["Main claim, as asked", rec.claim_asked],
    ["Main claim, neutral", rec.claim_neutral],
    ["Outcome", rec.outcome],
    ["Known answer", rec.truth],
    ["Check failure", rec.failure],
  ];
  return (
    <details open={open} className="rounded-2xl border border-line bg-surface text-sm">
      <summary className="cursor-pointer px-4 py-3 font-medium min-h-11 flex flex-wrap items-center gap-x-2">
        Behind the check <span className="font-normal text-muted">(not shown to a student)</span>
      </summary>
      <dl className="grid gap-3 px-4 pb-4">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k}>
            <dt className="label">{k}</dt>
            <dd className="mt-0.5">{v}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
