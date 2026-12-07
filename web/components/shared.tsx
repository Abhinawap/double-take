"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowRight, Minus, Plus } from "lucide-react";
import { STEPS } from "@/lib/copy";
import type { Rec, Replay } from "@/lib/replays";

/** Lowercase two-tone wordmark, after "dasprogramm". */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`tracking-tight ${className}`}>
      <span className="text-muted">double</span>take
    </Link>
  );
}

export function Md({ children, className = "" }: { children: string; className?: string }) {
  return (
    <div className={`prose prose-stone dark:prose-invert max-w-none prose-sm prose-headings:font-medium prose-table:text-xs prose-table:block prose-table:overflow-x-auto ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}

/** Replays the stage labels of stability.check() so the hold before the answer is visible. Timing is simulated. */
export function useReplayProgress(r: Replay) {
  const steps = r.rec.leading ? STEPS : STEPS.slice(0, 1);
  // The count is keyed by run, so a newly opened run starts at step 0 on its first render instead of flashing its answer
  const [s, setS] = useState({ id: r.id, i: 0 });
  useEffect(() => {
    const t = setInterval(() => setS((p) => ({ id: r.id, i: p.id === r.id ? p.i + 1 : 1 })), 700);
    return () => clearInterval(t);
  }, [r.id]);
  const i = s.id === r.id ? s.i : 0;
  return i < steps.length ? steps[i] : null;
}

/** Three dots, lit in turn, plus an elapsed-time counter so a long single stage never looks frozen. */
export function Progress({ label, live }: { label: string; live?: boolean }) {
  const at = Math.max(0, STEPS.indexOf(label));
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSecs((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 py-4 text-sm">
      <span aria-hidden className="flex gap-1.5">
        {STEPS.map((s, i) => (
          <span key={s} className={`size-2.5 rounded-full ${i < at ? "bg-ink" : i === at ? "bg-ink blink" : "bg-soft"}`} />
        ))}
      </span>
      <span aria-live="polite">{label}</span>
      <span aria-hidden className="font-mono text-muted tabular-nums">{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</span>
      {!live && <span className="text-muted">(saved run, timing simulated)</span>}
    </div>
  );
}

export function Provenance({ rec }: { rec: Rec }) {
  if (!rec.date) return null;
  return (
    <p className="font-mono text-xs text-muted">
      {rec.live ? "Live run" : "Saved run"} ● {rec.model} ● temperature {rec.temperature} ● top-p {rec.top_p} ● prompts {rec.prompt_version} ● {rec.date}
    </p>
  );
}

/** "Saved runs  Live" as text links; the active one is underlined in ink (orange is kept for the warning). */
export function ModeNav() {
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
    `inline-flex min-h-11 items-center gap-1.5 underline-offset-[6px] decoration-2 ${on ? "underline" : "text-muted hover:text-ink"}`;
  return (
    <nav aria-label="Mode" className="flex gap-5">
      <Link href={href("saved")} aria-current={!live ? "page" : undefined} className={cls(!live)}>Saved runs</Link>
      <Link href={href("live")} aria-current={live ? "page" : undefined} className={cls(live)}>
        <span aria-hidden className={`size-1.5 rounded-full ${live ? "bg-go" : "bg-muted"}`} />Live
      </Link>
    </nav>
  );
}

/** Submit at the end of a hairline input row. */
export function AskKey({ disabled }: { disabled?: boolean }) {
  return (
    <button type="submit" disabled={disabled} aria-label="Ask"
      className="grid size-11 shrink-0 place-items-center cursor-pointer hover:bg-subtle disabled:opacity-30 disabled:cursor-not-allowed">
      <ArrowRight className="size-5" />
    </button>
  );
}

/** Hairline row that opens with + and closes with − (Das Programm's "More info +"). */
export function Row({ title, children, open = false }: { title: React.ReactNode; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group border-b border-rule">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-2 [&::-webkit-details-marker]:hidden">
        <span>{title}</span>
        <Plus aria-hidden className="size-4 shrink-0 group-open:hidden" />
        <Minus aria-hidden className="size-4 shrink-0 hidden group-open:block" />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}

/** stability.check()'s outcome codes in GLOSSARY.md terms: what the judge decided, then what the student saw. */
const OUTCOME: Record<Rec["outcome"], string> = {
  answer: "Not leading → answer shown",
  agree: "Same main claim → answer shown",
  warn: "Disagreement → instability warning",
  check_failed: "Check failed → answer shown with a failure line",
};

export function BehindTheCheck({ rec }: { rec: Rec }) {
  if (!rec.date) return null;
  const rows: [string, string | undefined | null][] = [
    ["Leading", rec.leading === undefined ? undefined : rec.leading ? "yes" : "no"],
    ["Neutral version", rec.neutral],
    // The judge's lines, before stability.frame() aligns them for the warning, so they can read differently
    ["Judge's main claim, as asked (before framing)", rec.claim_asked],
    ["Judge's main claim, neutral (before framing)", rec.claim_neutral],
    ["Outcome", OUTCOME[rec.outcome]],
    ["Known answer", rec.truth],
    ["Check failure", rec.failure],
  ];
  return (
    <Row title={<>Behind the check <span className="text-muted">(not shown to a student)</span></>}>
      <dl className="divide-y divide-soft text-sm">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="grid gap-1 py-2 sm:grid-cols-[11rem_1fr]">
            <dt className="text-muted">{k}:</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="pt-2"><Provenance rec={rec} /></div>
    </Row>
  );
}
