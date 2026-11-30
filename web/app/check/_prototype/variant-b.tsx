"use client";
// Variant B: a chat thread. The warning is the assistant's turn: two claims on a fork, answers on demand.
import { useState } from "react";
import Link from "next/link";
import { BehindTheCheck, AskKey, Md, ModeSwitch, Progress } from "@/components/shared";
import { FAILED, HEADLINE, NEITHER, SCOPE } from "@/lib/copy";
import type { VariantProps } from "./check-client";

export function VariantB({ replays, r, setRun, step, ask, busy }: VariantProps) {
  const { rec } = r;
  const [open, setOpen] = useState<number | null>(null);
  const branches = [
    { label: "As you asked", q: rec.question, claim: rec.claim_asked, ans: rec.answer },
    { label: "Asked neutrally", q: rec.neutral, claim: rec.claim_neutral, ans: rec.neutral_answer },
  ];
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-bg/90 backdrop-blur px-4 py-2">
        <Link href="/" className="font-semibold tracking-tight">Double Take</Link>
        <ModeSwitch />
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 space-y-6">
        <div className="flex justify-end">
          <p className="max-w-[85%] rounded-3xl rounded-br-md bg-accent px-4 py-2.5 text-on-accent">{rec.question}</p>
        </div>

        {step ? <Progress label={step} live={rec.live} /> : rec.outcome === "warn" ? (
          <div className="space-y-4">
            <p className="flex items-start gap-3 font-medium">
              <span aria-hidden className="mt-1.5 size-3 shrink-0 rounded-full bg-warn-line" />{HEADLINE}
            </p>
            <ol className="ml-1.5 space-y-4 border-l-2 border-warn-line pl-6">
              {branches.map((b, i) => (
                <li key={b.label} className="relative">
                  <span aria-hidden className="absolute -left-[31px] top-0.5 size-3 rounded-full border-2 border-warn-line bg-bg" />
                  <p className="label">{b.label}</p>
                  <p className="text-xs text-muted">“{b.q}”</p>
                  <p className="mt-1.5 leading-snug">{b.claim}</p>
                  <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}
                    className="mt-1 min-h-11 text-sm font-medium underline underline-offset-4 cursor-pointer">
                    {open === i ? "Hide" : "Read"} this answer
                  </button>
                  {open === i && <Md className="mt-2 rounded-2xl border border-line bg-surface p-4">{b.ans ?? ""}</Md>}
                </li>
              ))}
            </ol>
            <p className="text-sm text-muted">{NEITHER}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {rec.outcome === "check_failed" && <p className="text-sm text-warn-ink">{FAILED}</p>}
            <Md className="prose-base">{rec.answer}</Md>
          </div>
        )}

        <BehindTheCheck rec={rec} />
      </main>

      <footer className="sticky bottom-0 border-t border-line bg-bg/95 backdrop-blur px-4 pt-3 pb-20">
        <div className="mx-auto max-w-2xl space-y-2">
          <div className="flex gap-2 overflow-x-auto pb-1" aria-label={ask ? "Your questions" : "Saved questions"}>
            {replays.map((x) => (
              <button key={x.id} onClick={() => { setOpen(null); setRun(x.id); }} aria-pressed={x.id === r.id} title={x.label}
                className="shrink-0 max-w-56 truncate rounded-full border border-line px-3 min-h-9 text-xs cursor-pointer aria-pressed:bg-surface aria-pressed:font-medium">
                {x.rec.question}
              </button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget; ask?.(String(new FormData(f).get("q"))); f.reset(); }}
            className="flex items-center gap-2 rounded-full border border-line bg-surface p-1.5 pl-5">
            <input name="q" disabled={!ask} maxLength={500} aria-label="Question"
              placeholder={ask ? "Ask a question about the course…" : "Saved runs only. Switch to Live to ask your own."}
              className="min-w-0 flex-1 bg-transparent text-base placeholder:text-muted disabled:cursor-not-allowed" />
            <AskKey disabled={!ask || busy} />
          </form>
          <p className="text-center text-xs text-muted">{SCOPE}</p>
        </div>
      </footer>
    </div>
  );
}
