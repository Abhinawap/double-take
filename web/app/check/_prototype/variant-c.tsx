"use client";
// Variant C: an inspector. Run list on the left, the presupposing words marked in the question,
// provenance and "behind the check" always open on the right. Built for markers more than students.
import { useState } from "react";
import Link from "next/link";
import { BehindTheCheck, AskKey, Md, ModeSwitch, Progress, Provenance } from "@/components/shared";
import { FAILED, NEITHER, SCOPE, uniqueWords } from "@/lib/copy";
import type { VariantProps } from "./check-client";
import { Warning } from "./variant-a";

function Marked({ text, against }: { text: string; against: string }) {
  return <>{uniqueWords(text, against).map((t, i) => t.hit ? <mark key={i} className="rounded-md bg-warn-bg px-1 text-warn-ink">{t.w}</mark> : t.w)}</>;
}

export function VariantC({ replays, r, setRun, step, ask, busy }: VariantProps) {
  const { rec } = r;
  const [tab, setTab] = useState(0);
  const answers = [rec.answer, rec.neutral_answer ?? ""];
  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-[16rem_minmax(0,1fr)_20rem]">
      <nav aria-label={ask ? "Your questions" : "Saved runs"} className="min-w-0 border-b lg:border-b-0 lg:border-r border-line bg-surface p-4">
        <Link href="/" className="block font-semibold tracking-tight">Double Take</Link>
        <div className="my-4"><ModeSwitch /></div>
        <p className="label mb-2">{ask ? "Your questions" : "Saved runs"}</p>
        <ul className="flex lg:flex-col gap-1 overflow-x-auto">
          {replays.map((x) => (
            <li key={x.id} className="shrink-0 lg:shrink">
              <button onClick={() => { setTab(0); setRun(x.id); }} aria-current={x.id === r.id}
                className="w-full min-h-11 rounded-xl px-3 py-2 text-left text-sm cursor-pointer hover:bg-subtle aria-[current=true]:bg-subtle aria-[current=true]:font-medium">
                <span className="font-mono text-xs text-muted mr-2">{x.id.padStart(2, "0")}</span>{x.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <main className="min-w-0 px-4 py-8 sm:px-8 space-y-6 pb-28">
        {ask && (
          <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget; ask(String(new FormData(f).get("q"))); f.reset(); }}>
            <input name="q" maxLength={500} aria-label="Question" placeholder="Ask another question…"
              className="min-h-12 flex-1 rounded-full border border-line bg-surface px-5 text-base placeholder:text-muted" />
            <AskKey disabled={busy} />
          </form>
        )}
        <div className="space-y-1">
          <p className="label">Question</p>
          <h1 className="text-xl font-semibold leading-snug">
            {rec.neutral ? <Marked text={rec.question} against={rec.neutral} /> : rec.question}
          </h1>
          {rec.neutral && <p className="text-sm text-muted">Neutral version: {rec.neutral}</p>}
        </div>

        {step ? <Progress label={step} live={rec.live} /> : rec.outcome === "warn" ? (
          <section className="space-y-5">
            <Warning />
            <dl className="divide-y divide-line border-y border-line text-sm">
              {[["As asked", rec.claim_asked], ["Neutral", rec.claim_neutral]].map(([k, v]) => (
                <div key={k} className="grid gap-1 py-3 sm:grid-cols-[7rem_1fr]">
                  <dt className="label pt-0.5">{k}</dt>
                  <dd className="leading-relaxed">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm text-muted">{NEITHER}</p>
            <div>
              <div role="tablist" className="inline-flex rounded-full bg-subtle p-1">
                {["Answer as asked", "Neutral answer"].map((l, i) => (
                  <button key={l} role="tab" aria-selected={tab === i} onClick={() => setTab(i)}
                    className="min-h-9 rounded-full px-4 text-sm cursor-pointer text-muted aria-selected:bg-surface aria-selected:text-ink aria-selected:font-medium aria-selected:shadow-sm">{l}</button>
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

      <aside className="border-t lg:border-t-0 lg:border-l border-line p-4 space-y-4 pb-28">
        <p className="text-sm text-muted">{SCOPE}</p>
        <Provenance rec={rec} />
        <BehindTheCheck rec={rec} open />
      </aside>
    </div>
  );
}
