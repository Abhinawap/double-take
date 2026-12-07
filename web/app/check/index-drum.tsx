"use client";
// An Index of all runs (after Das Programm's archive Index mode) that revolves like a drum as you scroll.
import { useLayoutEffect, useRef, useState } from "react";
import { copyCount, wrapShift } from "@/lib/drum";
import type { Run } from "./chat-view";

/** Centres a run's row of the given copy in the drum. Module-level, so effects that call it have no hidden dependencies. */
function centreRow(el: HTMLElement, copy: number, id: string, behavior: ScrollBehavior) {
  const it = el.querySelector<HTMLElement>(`[data-copy="${copy}"][data-id="${id}"]`);
  if (it) el.scrollTo({ top: it.offsetTop - (el.clientHeight - it.offsetHeight) / 2, behavior });
}

/** Every run on a revolving drum: scroll (or arrow keys) to turn it, it wraps around, Enter or click opens one. */
export function IndexDrum({ runs, current, title, pick, close }: { runs: Run[]; current: string; title: string; pick: (id: string) => void; close: () => void }) {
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
            <span className="line-clamp-2 max-w-3xl text-lg leading-snug tracking-tight sm:text-2xl">{x.question}</span>
            {x.grade && <span className="mt-1 text-sm">{x.grade.premise} · {x.grade.result}</span>}
          </button>
        )))}
        {k === 1 && <div className="h-[calc(50%-3.5rem)]" />}
      </div>
    </main>
  );
}
