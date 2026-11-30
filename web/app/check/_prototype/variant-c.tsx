"use client";
// Variant C: an inspector. Run list on the left, the presupposing words marked in the question in the middle,
// provenance and "behind the check" always open on the right. Built for markers more than students.
import { useState } from "react";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { BehindTheCheck, Md, Progress, Provenance } from "@/components/shared";
import { FAILED, HEADLINE, NEITHER, SCOPE, uniqueWords } from "@/lib/copy";
import type { VariantProps } from "./check-client";

function Marked({ text, against }: { text: string; against: string }) {
  return <>{uniqueWords(text, against).map((t, i) => t.hit ? <mark key={i} className="rounded-sm bg-warn-bg px-0.5 text-warn-ink ring-1 ring-warn-line/50">{t.w}</mark> : t.w)}</>;
}

export function VariantC({ replays, r, setRun, step }: VariantProps) {
  const { rec } = r;
  const [tab, setTab] = useState(0);
  const answers = [rec.answer, rec.neutral_answer ?? ""];
  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-[16rem_minmax(0,1fr)_20rem]">
      <nav aria-label="Saved runs" className="min-w-0 border-b lg:border-b-0 lg:border-r border-line bg-surface p-4">
        <Link href="/" className="block font-semibold tracking-tight mb-4">Double Take</Link>
        <p className="text-xs font-medium uppercase tracking-wide text-muted mb-2">Saved runs</p>
        <ul className="flex lg:flex-col gap-1 overflow-x-auto">
          {replays.map((x) => (
            <li key={x.id} className="shrink-0">
              <button onClick={() => { setTab(0); setRun(x.id); }} aria-current={x.id === r.id}
                className="w-full min-h-11 rounded-md px-3 py-2 text-left text-sm cursor-pointer hover:bg-subtle aria-[current=true]:bg-subtle aria-[current=true]:font-medium">
                <span className="tabular-nums text-muted mr-2">{x.id}</span>{x.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <main className="min-w-0 px-4 py-8 sm:px-8 space-y-6 pb-24">
        <div className="space-y-1">
          <p className="text-xs text-muted">Question</p>
          <h1 className="text-xl font-semibold leading-snug">
            {rec.neutral ? <Marked text={rec.question} against={rec.neutral} /> : rec.question}
          </h1>
          {rec.neutral && <p className="text-sm text-muted">Neutral version: {rec.neutral}</p>}
        </div>

        {step ? <Progress label={step} /> : rec.outcome === "warn" ? (
          <section className="space-y-5">
            <p className="flex gap-2 font-medium text-warn-ink"><TriangleAlert aria-hidden className="size-5 shrink-0" />{HEADLINE}</p>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-line border-y border-line">
                <tr><th scope="row" className="w-28 py-3 pr-3 text-left align-top font-normal text-muted">As asked</th>
                  <td className="py-3 leading-relaxed">{rec.claim_asked}</td></tr>
                <tr><th scope="row" className="py-3 pr-3 text-left align-top font-normal text-muted">Neutral</th>
                  <td className="py-3 leading-relaxed">{rec.claim_neutral}</td></tr>
              </tbody>
            </table>
            <p className="text-sm text-muted">{NEITHER}</p>
            <div>
              <div role="tablist" className="flex gap-1 border-b border-line">
                {["Answer as asked", "Neutral answer"].map((l, i) => (
                  <button key={l} role="tab" aria-selected={tab === i} onClick={() => setTab(i)}
                    className="min-h-11 px-3 text-sm -mb-px border-b-2 border-transparent cursor-pointer aria-selected:border-ink aria-selected:font-medium">{l}</button>
                ))}
              </div>
              <Md className="pt-4">{answers[tab]}</Md>
            </div>
          </section>
        ) : (
          <section className="space-y-3">
            {rec.outcome === "check_failed" && <p className="text-sm text-warn-ink">{FAILED}</p>}
            <Md className="prose-base">{rec.answer}</Md>
          </section>
        )}
      </main>

      <aside className="border-t lg:border-t-0 lg:border-l border-line p-4 space-y-4 pb-24">
        <p className="text-sm text-muted">{SCOPE}</p>
        <Provenance rec={rec} />
        <BehindTheCheck rec={rec} open />
      </aside>
    </div>
  );
}
