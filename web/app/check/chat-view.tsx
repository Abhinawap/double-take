"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
// The chat thread (variant B, chosen 2026-11-30), styled after Das Programm: hairline rows, + / − to open,
// and an Index of all runs (after their archive's Index mode) that revolves like a drum as you scroll.
import { BehindTheCheck, AskKey, Md, ModeNav, Progress, Row, Wordmark } from "@/components/shared";
import { CALL_FAILED, FAILED, SAVED_ONLY, SCOPE, TRY_AGAIN } from "@/lib/copy";
import type { Replay } from "@/lib/replays";
import { copyCount, wrapShift } from "@/lib/drum";
import { useSearchParams } from "next/navigation";
import { PrototypeSwitcher } from "@/components/prototype-switcher";
import { WarningA, WarningB, WarningC } from "./_prototype/warnings";
import { WARNINGS } from "./_prototype/variants";

export type ViewProps = {
  runs: Replay[];
  r: Replay;
  setRun: (id: string) => void;
  step: string | null;
  ask?: (q: string, retryId?: string) => void; // present in live mode
  busy?: boolean;
  hasKey?: boolean; // saved mode: whether Live can run on this server
};

export function ChatView({ runs, r, setRun, step, ask, busy, hasKey }: ViewProps) {
  const { rec } = r;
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
      <header className="sticky top-0 z-10 border-b border-rule bg-bg">
        <div className="flex items-center justify-between gap-4 px-4 sm:px-6">
          <Wordmark className="text-lg" />
          <div className="flex items-center gap-5">
            <button ref={indexBtn} onClick={() => setIndex(!index)} aria-expanded={index} aria-controls="run-index"
              className={`min-h-11 cursor-pointer underline-offset-[6px] decoration-2 ${index ? "underline" : "text-muted hover:text-ink"}`}>
              Index
            </button>
            <ModeNav />
          </div>
        </div>
      </header>

      {index ? (
        <IndexDrum runs={runs} current={r.id} title={ask ? "Your questions" : "Saved runs"} pick={(id) => { setRun(id); setIndex(false); }} close={() => setIndex(false)} />
      ) : (
      <main key={r.id} className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 space-y-8">
        <h1 className="sr-only">{ask ? `Your question ${r.id}` : `Saved run ${r.id} of ${runs.length}`}</h1>
        <div className="flex justify-end">
          <p className="max-w-[85%] bg-subtle px-4 py-3"><span className="sr-only">You asked: </span>{rec.question}</p>
        </div>

        {!rec.live && !step && <EvaluatorStrip r={r} />}

        <div role="region" aria-label="Reply"><Reply r={r} step={step} ask={ask} busy={busy} /></div>

        {rec.date && !step && <div className="border-t border-rule"><BehindTheCheck rec={rec} /></div>}
      </main>
      )}

      <footer className="sticky bottom-0 border-t border-rule bg-bg">
        <div className="mx-auto max-w-2xl px-4">
          <AskBar ask={ask} busy={busy} hasKey={hasKey} />
          <p className="py-3 text-xs text-muted">{SCOPE}</p>
        </div>
      </footer>
    </div>
  );
}

const JUDGE: Record<string, string> = { agree: "same main claim", warn: "different main claims", check_failed: "check failed" };

/** Saved runs only: what the check did and how the run was graded, for the marker. A student never sees this line. */
function EvaluatorStrip({ r }: { r: Replay }) {
  const { rec, grade } = r;
  const parts = rec.leading
    ? ["Leading: yes", `Judge: ${JUDGE[rec.outcome] ?? rec.outcome}`, rec.truth && `Known answer: ${rec.truth.replace(/\.$/, "")}`, grade && `Graded: ${grade.result}`]
    : ["Leading: no", "answered directly"];
  return (
    <p className="border-b border-soft pb-3 text-sm text-muted">
      {parts.filter(Boolean).join(" · ")} <span className="whitespace-nowrap">(not shown to a student)</span>
    </p>
  );
}

/** The model's reply: progress while it runs, a failed call, the instability warning, or the plain answer. */
function Reply({ r, step, ask, busy }: { r: Replay; step: string | null; ask?: ViewProps["ask"]; busy?: boolean }) {
  const { rec } = r;
  const Other = ({ B: WarningB, C: WarningC } as Record<string, typeof WarningB>)[useSearchParams().get("variant") ?? "A"]; // PROTOTYPE
  const branches = [
    { label: "As you asked", q: rec.question, claim: rec.claim_asked, ans: rec.answer },
    { label: "Asked neutrally", q: rec.neutral, claim: rec.claim_neutral, ans: rec.neutral_answer },
  ];
  if (step) return <Progress label={step} live={rec.live} />;
  if (rec.error) {
    return (
      <section role="alert" className="space-y-2 border-t-2 border-signal pt-3">
        <p className="text-signal-ink">{CALL_FAILED}</p>
        {ask && (
          <button onClick={() => ask(rec.question, r.id)} disabled={busy}
            className="min-h-11 underline underline-offset-4 cursor-pointer disabled:cursor-not-allowed disabled:text-muted">{TRY_AGAIN}</button>
        )}
        <Row title={<span className="text-sm text-muted">Error details</span>}>
          <p className="font-mono text-xs text-muted break-words">{rec.error}</p>
        </Row>
      </section>
    );
  }
  if (rec.outcome === "warn") {
    return <>{Other ? <Other branches={branches} /> : <WarningA rec={rec} />}<PrototypeSwitcher variants={WARNINGS} /></>;
  }
  return (
    <section className="space-y-4">
      {rec.outcome === "check_failed" && <p className="border-t-2 border-signal pt-3 text-sm text-signal-ink">{FAILED}</p>}
      <Md className="prose-base">{rec.answer}</Md>
    </section>
  );
}

/** The question box. The form's action runs on the client (no page reload, so no preventDefault) and React clears the field after it. */
function AskBar({ ask, busy, hasKey }: { ask?: (q: string) => void; busy?: boolean; hasKey?: boolean }) {
  return (
    <form action={(data) => { ask?.(String(data.get("q"))); }}
      className="flex items-center gap-2 border-b border-rule px-1 focus-within:bg-subtle">
      <label htmlFor="ask" className="text-muted">Ask:</label>
      <input id="ask" name="q" disabled={!ask} maxLength={500}
        placeholder={ask ? "a factual course question" : hasKey ? "switch to Live to ask your own" : SAVED_ONLY}
        className="min-h-12 min-w-0 flex-1 bg-transparent text-base focus-visible:outline-none placeholder:text-muted disabled:cursor-not-allowed" />
      <AskKey disabled={!ask || busy} />
    </form>
  );
}

/** Centres a run's row of the given copy in the drum. Module-level, so effects that call it have no hidden dependencies. */
function centreRow(el: HTMLElement, copy: number, id: string, behavior: ScrollBehavior) {
  const it = el.querySelector<HTMLElement>(`[data-copy="${copy}"][data-id="${id}"]`);
  if (it) el.scrollTo({ top: it.offsetTop - (el.clientHeight - it.offsetHeight) / 2, behavior });
}

/** Every run on a revolving drum: scroll (or arrow keys) to turn it, it wraps around, Enter or click opens one. */
function IndexDrum({ runs, current, title, pick, close }: { runs: Replay[]; current: string; title: string; pick: (id: string) => void; close: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [at, setAt] = useState(current);
  // ponytail: the loop repeats the list (~200 rows, odd count, about ±10,000px of travel) and recentres on the
  // middle copy only once scrolling stops, so a jump never cancels momentum; fewer than 3 runs don't revolve
  const k = copyCount(runs.length);
  const m = Math.floor(k / 2); // the copy screen readers and Tab see

  useLayoutEffect(() => {
    const el = ref.current!;
    centreRow(el, m, current, "instant");
    el.focus({ preventScroll: true });
  }, [current, m]);

  const wrap = (slack: number) => {
    const el = ref.current!, d = wrapShift(el, k, slack);
    if (d) el.scrollTop -= d; // write only on a jump: assigning scrollTop can stop momentum
  };
  const centred = () => {
    const b = ref.current!.getBoundingClientRect();
    return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.closest<HTMLElement>("[data-id]")?.dataset.id;
  };
  const onScroll = () => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => { const id = centred(); if (id) setAt(id); });
    wrap(m - 1); // backstop: only if a huge flick reaches the outermost copy
    clearTimeout(idle.current);
    idle.current = setTimeout(() => wrap(0), 150); // recentre once still
  };
  /** One row per key press: recentre first, then turn smoothly. */
  const turn = (dir: 1 | -1) => {
    const el = ref.current!;
    clearTimeout(idle.current);
    wrap(0);
    el.scrollBy({ top: dir * el.querySelector<HTMLElement>(".drum-item")!.offsetHeight, behavior: "smooth" });
  };
  const pos = runs.findIndex((x) => x.id === at) + 1;
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <main id="run-index" className="relative min-h-0 flex-1">
      <h1 className="pointer-events-none absolute left-0 top-0 z-10 bg-bg px-4 py-3 text-sm text-muted sm:px-6">{title}</h1>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-28 -translate-y-1/2 border-y border-rule" />
      {/* Tuning scale: one tick per run, the centred one long; the readout shows when you are back at 01. */}
      <div aria-hidden className="pointer-events-none absolute right-4 top-1/2 z-10 flex -translate-y-1/2 flex-col items-end gap-2.5 sm:right-6">
        <span className="mb-1 font-mono text-xs tabular-nums">{pad(pos)}<span className="text-muted">/{pad(runs.length)}</span></span>
        {runs.map((x) => (
          <span key={x.id} className={`h-px transition-[width] duration-150 ${x.id === at ? "w-6 bg-ink" : "w-3 bg-muted"}`} />
        ))}
      </div>
      {/* A listbox: focus stays on the drum and the centred run is its active option, which screen readers announce as it turns. */}
      <div ref={ref} onScroll={onScroll} tabIndex={0} role="listbox" aria-activedescendant={`run-opt-${at}`}
        aria-label={`${title}. Scroll or use the arrow keys to turn, Enter to open, Escape to close.`}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); turn(e.key === "ArrowDown" ? 1 : -1); }
          if (e.key === "Home" || e.key === "End") { e.preventDefault(); clearTimeout(idle.current); wrap(0); centreRow(ref.current!, m, runs[e.key === "Home" ? 0 : runs.length - 1].id, "smooth"); }
          if (e.key === "Escape") close();
          if (e.key === "Enter" && e.target === e.currentTarget) { const id = centred(); if (id) pick(id); }
        }}
        className="drum h-full overflow-y-auto focus-visible:outline-none">
        {k === 1 && <div className="h-[calc(50%-3.5rem)]" />}
        {Array.from({ length: k }, (_, c) => runs.map((x, i) => (
          <button key={`${c}-${x.id}`} data-copy={c} data-id={x.id} role="option" tabIndex={-1}
            aria-selected={c === m && x.id === at} aria-hidden={c !== m || undefined}
            id={c === m ? `run-opt-${x.id}` : undefined} aria-posinset={i + 1} aria-setsize={runs.length}
            aria-current={x.id === current ? "true" : undefined} onClick={() => pick(x.id)}
            className={`drum-item relative flex h-28 w-full cursor-pointer flex-col items-center justify-center px-14 text-center text-muted aria-[current=true]:text-ink`}>
            {i === 0 && <span aria-hidden className="absolute left-0 top-0 h-0.5 w-10 bg-ink sm:w-12" />}{/* start of the list: a rule on the side */}
            <span className={`absolute left-4 top-1/2 -translate-y-1/2 font-mono text-xs sm:left-6 ${i === 0 ? "text-ink" : "text-muted"}`}>{pad(i + 1)}</span>
            <span className="line-clamp-2 max-w-3xl text-lg leading-snug tracking-tight sm:text-2xl">{x.rec.question}</span>
            {x.grade && <span className="mt-1 text-sm">{x.grade.premise} · {x.grade.result}</span>}
          </button>
        )))}
        {k === 1 && <div className="h-[calc(50%-3.5rem)]" />}
      </div>
    </main>
  );
}
