"use client";
import { useEffect, useRef, useState } from "react";
// The chat thread (chosen 2026-11-30), styled after Das Programm: hairline rows, + / − to open, and the run Index.
import { AskKey, Md, ModeNav, Row, SiteHeader } from "@/components/shared";
import { CALL_FAILED, FAILED, SAVED_ONLY, SCOPE, STEPS, TRY_AGAIN } from "@/lib/copy";
import type { Grade, Rec } from "@/lib/saved-runs";
import { BehindTheCheck, EvaluatorStrip } from "./behind";
import { IndexDrum } from "./index-drum";
import { Progress } from "./progress";
import { Warning } from "./warning";

/** A run in the thread: a saved run always has its record; a live run has one once the check returns, or a failed call. */
export type Run = { id: string; question: string; rec?: Rec; error?: string; grade?: Grade };
export type Mode =
  | { kind: "saved"; hasKey: boolean } // whether Live can run on this server
  | { kind: "live"; ask: (q: string, retryId?: string) => void; busy: boolean };

export function ChatView({ runs, r, setRun, step, mode }: { runs: Run[]; r: Run; setRun: (id: string) => void; step: string | null; mode: Mode }) {
  const saved = mode.kind === "saved";
  const [index, setIndex] = useState(false);
  // When the Index closes (pick, Esc or the button), focus returns to the Index button instead of falling to <body>
  const indexBtn = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !index) indexBtn.current?.focus();
    wasOpen.current = index;
  }, [index]);
  return (
    <div className={`flex flex-col ${index ? "h-dvh" : "min-h-dvh"}`}>
      <SiteHeader className="sticky top-0 z-10 bg-bg">
        <div className="flex items-center gap-5">
          <button ref={indexBtn} onClick={() => setIndex(!index)} aria-expanded={index} aria-controls="run-index"
            className={`min-h-11 cursor-pointer underline-offset-[6px] decoration-2 ${index ? "underline" : "text-muted hover:text-ink"}`}>
            Index
          </button>
          <ModeNav />
        </div>
      </SiteHeader>

      {index ? (
        <IndexDrum runs={runs} current={r.id} title={saved ? "Saved runs" : "Your questions"} pick={(id) => { setRun(id); setIndex(false); }} close={() => setIndex(false)} />
      ) : (
      <main key={r.id} className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 space-y-8">
        <h1 className="sr-only">{saved ? `Saved run ${r.id} of ${runs.length}` : `Your question ${r.id}`}</h1>
        <div className="flex justify-end">
          <p className="max-w-[85%] bg-subtle px-4 py-3"><span className="sr-only">You asked: </span>{r.question}</p>
        </div>

        {saved && r.rec && !step && <EvaluatorStrip rec={r.rec} grade={r.grade} />}

        <div role="region" aria-label="Reply"><Reply r={r} step={step} mode={mode} /></div>

        {r.rec && !step && <div className="border-t border-rule"><BehindTheCheck rec={r.rec} live={!saved} /></div>}
      </main>
      )}

      <footer className="sticky bottom-0 border-t border-rule bg-bg">
        <div className="mx-auto max-w-2xl px-4">
          <AskBar mode={mode} />
          <p className="py-3 text-xs text-muted">{SCOPE}</p>
        </div>
      </footer>
    </div>
  );
}

/** The model's reply: a failed call, progress while it runs, the instability warning, or the plain answer. */
function Reply({ r, step, mode }: { r: Run; step: string | null; mode: Mode }) {
  const { rec } = r;
  if (r.error) {
    return (
      <section role="alert" className="space-y-2 border-t-2 border-signal pt-3">
        <p className="text-signal-ink">{CALL_FAILED}</p>
        {mode.kind === "live" && (
          <button onClick={() => mode.ask(r.question, r.id)} disabled={mode.busy}
            className="min-h-11 underline underline-offset-4 cursor-pointer disabled:cursor-not-allowed disabled:text-muted">{TRY_AGAIN}</button>
        )}
        <Row title={<span className="text-sm text-muted">Error details</span>}>
          <p className="font-mono text-xs text-muted break-words">{r.error}</p>
        </Row>
      </section>
    );
  }
  if (step || !rec) return <Progress label={step ?? STEPS[0]} live={mode.kind === "live"} />;
  if (rec.outcome === "warn") return <Warning rec={rec} />;
  return (
    <section className="space-y-4">
      {rec.outcome === "check_failed" && <p className="border-t-2 border-signal pt-3 text-sm text-signal-ink">{FAILED}</p>}
      <Md className="prose-base">{rec.answer}</Md>
    </section>
  );
}

/** The question box. The form's action runs on the client (no page reload, so no preventDefault) and React clears the field after it. */
function AskBar({ mode }: { mode: Mode }) {
  const live = mode.kind === "live";
  return (
    <form action={(data) => { if (live) mode.ask(String(data.get("q"))); }}
      className="flex items-center gap-2 border-b border-rule px-1 focus-within:bg-subtle">
      <label htmlFor="ask" className="text-muted">Ask:</label>
      <input id="ask" name="q" disabled={!live} maxLength={500}
        placeholder={live ? "a factual course question" : mode.hasKey ? "switch to Live to ask your own" : SAVED_ONLY}
        className="min-h-12 min-w-0 flex-1 bg-transparent text-base focus-visible:outline-none placeholder:text-muted disabled:cursor-not-allowed" />
      <AskKey disabled={!live || mode.busy} />
    </form>
  );
}
