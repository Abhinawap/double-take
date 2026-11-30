"use client";
// Variant B: a chat thread. The warning is the assistant's turn: a fork of two claims, answers behind tabs.
import { useState } from "react";
import Link from "next/link";
import { ArrowUp, GitFork } from "lucide-react";
import { BehindTheCheck, Md, Progress } from "@/components/shared";
import { FAILED, HEADLINE, NEITHER, SCOPE } from "@/lib/copy";
import type { VariantProps } from "./check-client";

export function VariantB({ replays, r, setRun, step }: VariantProps) {
  const { rec } = r;
  const [tab, setTab] = useState<0 | 1 | null>(null);
  const branches = [
    { label: "As you asked", q: rec.question, claim: rec.claim_asked, ans: rec.answer },
    { label: "Asked neutrally", q: rec.neutral, claim: rec.claim_neutral, ans: rec.neutral_answer },
  ];
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-bg/90 backdrop-blur px-4 py-3">
        <Link href="/" className="font-semibold tracking-tight">Double Take</Link>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 space-y-6">
        <div className="flex justify-end">
          <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-accent px-4 py-2.5 text-on-accent">{rec.question}</p>
        </div>

        {step ? <Progress label={step} /> : rec.outcome === "warn" ? (
          <div className="space-y-4">
            <p className="font-medium">{HEADLINE}</p>
            <ol className="relative space-y-3 border-l-2 border-warn-line pl-5">
              {branches.map((b, i) => (
                <li key={b.label} className="relative">
                  <span aria-hidden className="absolute -left-[27px] top-1.5 size-3 rounded-full border-2 border-warn-line bg-bg" />
                  <p className="text-xs text-muted">{b.label}: “{b.q}”</p>
                  <p className="mt-1 leading-snug">{b.claim}</p>
                  <button onClick={() => setTab(tab === i ? null : (i as 0 | 1))} aria-expanded={tab === i}
                    className="mt-1 min-h-11 text-sm font-medium underline underline-offset-4 cursor-pointer">
                    {tab === i ? "Hide" : "Read"} this answer
                  </button>
                  {tab === i && <Md className="mt-2 rounded-lg border border-line bg-surface p-4">{b.ans ?? ""}</Md>}
                </li>
              ))}
            </ol>
            <p className="flex items-center gap-2 text-sm text-muted"><GitFork aria-hidden className="size-4" />{NEITHER}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {rec.outcome === "check_failed" && <p className="text-sm text-warn-ink">{FAILED}</p>}
            <Md className="prose-base">{rec.answer}</Md>
          </div>
        )}

        <BehindTheCheck rec={rec} />
      </main>

      <footer className="sticky bottom-0 border-t border-line bg-bg/95 backdrop-blur px-4 pt-3 pb-16">
        <div className="mx-auto max-w-2xl space-y-2">
          <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Saved questions">
            {replays.map((x) => (
              <button key={x.id} onClick={() => { setTab(null); setRun(x.id); }} aria-pressed={x.id === r.id} title={x.label}
                className="shrink-0 max-w-56 truncate rounded-full border border-line px-3 min-h-9 text-xs cursor-pointer aria-pressed:bg-subtle aria-pressed:font-medium">
                {x.rec.question}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface p-2">
            <input disabled placeholder="Live questions need an API key. Pick a saved question above." aria-label="Question"
              className="flex-1 bg-transparent px-2 text-base placeholder:text-muted disabled:cursor-not-allowed" />
            <button disabled aria-label="Ask" className="grid size-10 place-items-center rounded-xl bg-accent text-on-accent opacity-40">
              <ArrowUp className="size-4" />
            </button>
          </div>
          <p className="text-center text-xs text-muted">{SCOPE}</p>
        </div>
      </footer>
    </div>
  );
}
