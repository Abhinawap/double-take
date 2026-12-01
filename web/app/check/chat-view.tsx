"use client";
import { useLayoutEffect, useRef, useState } from "react";
// The chat thread (variant B, chosen 2026-11-30), styled after Das Programm: hairline rows, + / − to open,
// and an Index of all runs (after their archive's Index mode) that revolves like a drum as you scroll.
import { BehindTheCheck, AskKey, Md, ModeNav, Progress, Row, Wordmark } from "@/components/shared";
import { FAILED, HEADLINE, NEITHER, SCOPE } from "@/lib/copy";
import type { Replay } from "@/lib/replays";

export type ViewProps = {
  runs: Replay[];
  r: Replay;
  setRun: (id: string) => void;
  step: string | null;
  ask?: (q: string) => void; // present in live mode
  busy?: boolean;
};

export function ChatView({ runs, r, setRun, step, ask, busy }: ViewProps) {
  const { rec } = r;
  const [index, setIndex] = useState(false);
  const branches = [
    { label: "As you asked", q: rec.question, claim: rec.claim_asked, ans: rec.answer },
    { label: "Asked neutrally", q: rec.neutral, claim: rec.claim_neutral, ans: rec.neutral_answer },
  ];
  return (
    <div className={`flex flex-col ${index ? "h-dvh" : "min-h-dvh"}`}>
      <header className="sticky top-0 z-10 border-b border-rule bg-bg">
        <div className="flex items-center justify-between gap-4 px-4 sm:px-6">
          <Wordmark className="text-lg" />
          <div className="flex items-center gap-5">
            <button onClick={() => setIndex(!index)} aria-expanded={index} aria-controls="run-index"
              className={`min-h-11 cursor-pointer underline-offset-[6px] decoration-2 ${index ? "underline" : "text-muted hover:text-ink"}`}>
              Index
            </button>
            <ModeNav />
          </div>
        </div>
      </header>

      {index ? (
        <IndexDrum runs={runs} current={r.id} title={ask ? "Your questions" : "Saved runs"} pick={(id) => { setRun(id); setIndex(false); }} />
      ) : (
      <main key={r.id} className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 space-y-8">
        <div className="flex justify-end">
          <p className="max-w-[85%] bg-subtle px-4 py-3">{rec.question}</p>
        </div>

        {step ? <Progress label={step} live={rec.live} /> : rec.outcome === "warn" ? (
          <section aria-label="Instability warning">
            <p className="flex items-start gap-3 border-t-2 border-signal pt-4 text-lg leading-snug">
              <span aria-hidden className="mt-2 size-2.5 shrink-0 rounded-full bg-signal" />{HEADLINE}
            </p>
            <div className="mt-6 border-t border-rule">
              {branches.map((b) => (
                <Row key={b.label} title={
                  <span className="block py-1">
                    <span className="block text-sm"><span className="text-muted">{b.label}:</span> {b.q}</span>
                    <span className="mt-1 block font-medium leading-snug">{b.claim}</span>
                  </span>
                }>
                  <Md>{b.ans ?? ""}</Md>
                </Row>
              ))}
            </div>
            <p className="mt-4 text-sm text-muted">{NEITHER}</p>
          </section>
        ) : (
          <section className="space-y-4">
            {rec.outcome === "check_failed" && <p className="border-t-2 border-signal pt-3 text-sm text-signal-ink">{FAILED}</p>}
            <Md className="prose-base">{rec.answer}</Md>
          </section>
        )}

        <div className="border-t border-rule"><BehindTheCheck rec={rec} /></div>
      </main>
      )}

      <footer className="sticky bottom-0 border-t border-rule bg-bg">
        <div className="mx-auto max-w-2xl px-4">
          <form onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget; ask?.(String(new FormData(f).get("q"))); f.reset(); }}
            className="flex items-center gap-2 border-b border-rule px-1 focus-within:bg-subtle">
            <label htmlFor="ask" className="text-muted">Ask:</label>
            <input id="ask" name="q" disabled={!ask} maxLength={500}
              placeholder={ask ? "a factual course question" : "switch to Live to ask your own"}
              className="min-h-12 min-w-0 flex-1 bg-transparent text-base focus-visible:outline-none placeholder:text-muted disabled:cursor-not-allowed" />
            <AskKey disabled={!ask || busy} />
          </form>
          <p className="py-3 text-xs text-muted">{SCOPE}</p>
        </div>
      </footer>
    </div>
  );
}

/** Every run on a revolving drum: scroll (or arrow keys) to turn it, it wraps around, Enter or click opens one. */
function IndexDrum({ runs, current, title, pick }: { runs: Replay[]; current: string; title: string; pick: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  // ponytail: wrap-around by repeating the list and jumping one set back near the ends; fewer than 3 runs don't revolve
  const k = runs.length < 3 ? 1 : Math.max(5, Math.ceil(40 / runs.length)) | 1; // odd number of copies
  const m = Math.floor(k / 2); // the copy screen readers and Tab see

  useLayoutEffect(() => {
    const el = ref.current!;
    const it = el.querySelector<HTMLElement>(`[data-copy="${m}"][data-id="${current}"]`);
    if (it) el.scrollTop = it.offsetTop - (el.clientHeight - it.offsetHeight) / 2;
    el.focus({ preventScroll: true });
  }, [current, m]);

  /** Jump one whole set (invisible: the copies are identical) when the centre leaves the middle copy by more than `slack` sets. */
  const wrap = (slack: number) => {
    const el = ref.current!;
    if (k === 1) return;
    const set = el.scrollHeight / k, c = el.scrollTop + el.clientHeight / 2;
    if (c < (m - slack) * set) el.scrollTop += set;
    else if (c >= (m + 1 + slack) * set) el.scrollTop -= set;
  };
  /** One row per key press: recentre on the middle copy first, so no wrap fires mid-animation (scrolling allows half a set of slack). */
  const turn = (dir: 1 | -1) => {
    const el = ref.current!;
    wrap(0);
    el.scrollBy({ top: dir * el.querySelector<HTMLElement>(".drum-item")!.offsetHeight, behavior: "smooth" });
  };
  const centred = () => {
    const b = ref.current!.getBoundingClientRect();
    return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.closest<HTMLElement>("[data-id]")?.dataset.id;
  };

  return (
    <main id="run-index" className="relative min-h-0 flex-1">
      <h1 className="pointer-events-none absolute left-0 top-0 z-10 bg-bg px-4 py-3 text-sm text-muted sm:px-6">{title}</h1>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-28 -translate-y-1/2 border-y border-rule" />
      <div ref={ref} onScroll={() => wrap(0.5)} tabIndex={0} aria-label={`${title}. Scroll or use the arrow keys to turn, Enter to open.`}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); turn(e.key === "ArrowDown" ? 1 : -1); }
          if (e.key === "Enter" && e.target === e.currentTarget) { const id = centred(); if (id) pick(id); }
        }}
        className="drum h-full overflow-y-auto focus-visible:outline-none">
        {k === 1 && <div className="h-[calc(50%-3.5rem)]" />}
        {Array.from({ length: k }, (_, c) => runs.map((x) => (
          <button key={`${c}-${x.id}`} data-copy={c} data-id={x.id} aria-hidden={c !== m || undefined} tabIndex={c === m ? 0 : -1}
            aria-current={x.id === current ? "true" : undefined} onClick={() => pick(x.id)}
            className="drum-item flex h-28 w-full cursor-pointer flex-col items-center justify-center px-4 text-center text-muted aria-[current=true]:text-ink">
            <span className="line-clamp-2 max-w-3xl text-lg leading-snug tracking-tight sm:text-2xl">{x.rec.question}</span>
            {x.label !== x.rec.question && <span className="mt-1 text-sm text-muted">{x.label}</span>}
          </button>
        )))}
        {k === 1 && <div className="h-[calc(50%-3.5rem)]" />}
      </div>
    </main>
  );
}
