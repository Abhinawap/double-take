"use client";
// Variant A: the Streamlit layout, tidied. One column, question on top, warning then two equal panels.
import Link from "next/link";
import { BehindTheCheck, AskKey, Md, ModeSwitch, Progress, Provenance } from "@/components/shared";
import { FAILED, HEADLINE, NEITHER, SCOPE, firstParagraph } from "@/lib/copy";
import type { VariantProps } from "./check-client";

export function Warning({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-start gap-3 rounded-2xl bg-warn-bg p-4 text-warn-ink ${className}`}>
      <span aria-hidden className="mt-1 size-3 shrink-0 rounded-full bg-warn-line" />
      <p className="font-medium">{HEADLINE}</p>
    </div>
  );
}

export function VariantA({ replays, r, setRun, step, ask, busy }: VariantProps) {
  const { rec } = r;
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12 space-y-6 pb-28">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="text-lg font-semibold tracking-tight">Double Take</Link>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2">
            <span className="label">{ask ? "Your questions" : "Saved run"}</span>
            <select value={r.id} onChange={(e) => setRun(e.target.value)}
              className="min-h-11 max-w-64 rounded-full border border-line bg-surface px-4 text-sm text-ink">
              {replays.map((x) => <option key={x.id} value={x.id}>{x.id}. {x.label}</option>)}
            </select>
          </label>
          <ModeSwitch />
        </div>
      </header>

      <form key={r.id} className="space-y-2" onSubmit={(e) => { e.preventDefault(); ask?.(String(new FormData(e.currentTarget).get("q"))); }}>
        <label htmlFor="q" className="label">Question</label>
        <div className="flex items-center gap-2">
          <input id="q" name="q" readOnly={!ask} defaultValue={rec.question} maxLength={500}
            className="min-h-12 flex-1 rounded-full border border-line bg-surface px-5 text-base read-only:text-muted" />
          {ask && <AskKey disabled={busy} />}
        </div>
        <p className="text-sm text-muted">{SCOPE}</p>
        <Provenance rec={rec} />
      </form>

      {step ? <Progress label={step} live={rec.live} /> : rec.outcome === "warn" ? (
        <section className="space-y-4">
          <Warning />
          <div className="grid gap-4 md:grid-cols-2">
            {([["You asked", rec.question, rec.claim_asked, rec.answer], ["Asked neutrally", rec.neutral, rec.claim_neutral, rec.neutral_answer]] as const).map(
              ([label, q, claim, ans]) => (
                <article key={label} className="rounded-2xl border border-line bg-surface p-5 space-y-3">
                  <p className="text-xs text-muted"><span className="label">{label}</span><br />{q}</p>
                  <p className="font-semibold leading-snug">{claim}</p>
                  <Md>{firstParagraph(ans ?? "")}</Md>
                  <details>
                    <summary className="cursor-pointer text-sm font-medium min-h-11 flex items-center">Full answer</summary>
                    <Md>{ans ?? ""}</Md>
                  </details>
                </article>
              ),
            )}
          </div>
          <p className="text-sm text-muted">{NEITHER}</p>
        </section>
      ) : (
        <section className="space-y-3">
          {rec.outcome === "check_failed" && <p className="rounded-2xl bg-warn-bg p-3 text-sm text-warn-ink">{FAILED}</p>}
          <Md className="prose-base">{rec.answer}</Md>
        </section>
      )}

      <BehindTheCheck rec={rec} />
    </main>
  );
}
