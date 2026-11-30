"use client";
// Variant A: the Streamlit layout, tidied. One column, question on top, warning then two equal columns.
import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { BehindTheCheck, Md, Progress, Provenance } from "@/components/shared";
import { FAILED, HEADLINE, NEITHER, SCOPE, firstParagraph } from "@/lib/copy";
import type { VariantProps } from "./check-client";

export function VariantA({ replays, r, setRun, step }: VariantProps) {
  const { rec } = r;
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="text-lg font-semibold tracking-tight">Double Take</Link>
        <label className="flex items-center gap-2 text-sm text-muted">
          Saved run
          <select
            value={r.id}
            onChange={(e) => setRun(e.target.value)}
            className="min-h-11 rounded-md border border-line bg-surface px-3 text-ink"
          >
            {replays.map((x) => <option key={x.id} value={x.id}>{x.id}. {x.label}</option>)}
          </select>
        </label>
      </header>

      <div className="space-y-2">
        <label htmlFor="q" className="text-sm font-medium">Question</label>
        <input id="q" readOnly value={rec.question} className="w-full min-h-12 rounded-lg border border-line bg-surface px-4 text-base" />
        <p className="text-sm text-muted">{SCOPE}</p>
        <Provenance rec={rec} />
      </div>

      {step ? <Progress label={step} /> : rec.outcome === "warn" ? (
        <section aria-labelledby="warn" className="space-y-4">
          <div className="flex gap-3 rounded-lg border-l-4 border-warn-line bg-warn-bg p-4 text-warn-ink">
            <TriangleAlert aria-hidden className="size-5 shrink-0 mt-0.5" />
            <p id="warn" className="font-medium">{HEADLINE}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {([["You asked", rec.question, rec.claim_asked, rec.answer], ["Asked neutrally", rec.neutral, rec.claim_neutral, rec.neutral_answer]] as const).map(
              ([label, q, claim, ans]) => (
                <article key={label} className="rounded-lg border border-line bg-surface p-4 space-y-3">
                  <p className="text-xs text-muted"><span className="font-medium uppercase tracking-wide">{label}</span>: {q}</p>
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
          {rec.outcome === "check_failed" && <p className="rounded-md bg-warn-bg p-3 text-sm text-warn-ink">{FAILED}</p>}
          <Md className="prose-base">{rec.answer}</Md>
        </section>
      )}

      <BehindTheCheck rec={rec} />
    </main>
  );
}
