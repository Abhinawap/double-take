"use client";
import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AskKey, ModeNav, Wordmark, useReplayProgress } from "@/components/shared";
import Link from "next/link";
import { LEADING_HINT, LIVE_NEEDS_KEY, SAVED_ONLY, SCOPE, STEPS } from "@/lib/copy";
import type { Rec, Replay } from "@/lib/replays";
import { ChatView } from "./chat-view";

/** A live run: pending until it has a record or a failed call (`error`). */
type LiveRun = { id: string; question: string; rec?: Rec; error?: string };

/** Live runs: in memory for this tab only (no persistence, by design for a prototype). */
function useLive() {
  const [runs, setRuns] = useState<LiveRun[]>([]);
  const [sel, setSel] = useState<string>();
  const [step, setStep] = useState<string | null>(null);

  /** Asks a question; `retryId` re-asks a failed run in place instead of adding a new one. */
  async function ask(question: string, retryId?: string) {
    const q = question.trim();
    if (!q || step) return;
    const id = retryId ?? String(runs.length + 1);
    const pending: LiveRun = { id, question: q };
    setRuns((rs) => (retryId ? rs.map((x) => (x.id === id ? pending : x)) : [...rs, pending]));
    setSel(id);
    setStep(STEPS[0]);
    try {
      const res = await fetch("/api/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q }) });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error ?? `HTTP ${res.status}`);
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = "", rec: Rec | undefined;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        for (let i; (i = buf.indexOf("\n")) >= 0; buf = buf.slice(i + 1)) {
          const msg = buf.slice(0, i).trim() && JSON.parse(buf.slice(0, i));
          if (!msg) continue;
          if (msg.error) throw new Error(msg.error);
          if (msg.step) setStep(msg.step);
          if (msg.rec) rec = msg.rec;
        }
      }
      if (!rec) throw new Error("The check ended without a result.");
      setRuns((rs) => rs.map((x) => (x.id === id ? { ...x, rec } : x)));
    } catch (e) {
      // API or network failure: keep the question, show no answer, offer a retry (as app.py does)
      const error = e instanceof Error ? e.message : String(e);
      setRuns((rs) => rs.map((x) => (x.id === id ? { ...x, error } : x)));
    } finally {
      setStep(null);
    }
  }
  return { runs, sel, setSel, step, ask };
}

function LiveStart({ ask, busy, hasKey }: { ask: (q: string) => void; busy: boolean; hasKey: boolean }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-rule">
        <div className="flex items-center justify-between px-4 sm:px-6"><Wordmark className="text-lg" /><ModeNav /></div>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-16">
        <p className="flex items-center gap-2 text-sm"><span aria-hidden className={`size-2 rounded-full ${hasKey ? "bg-go" : "bg-muted"}`} />Live</p>
        {!hasKey && (
          <p role="status" className="mt-3 border-t-2 border-signal pt-3 text-sm">
            {SAVED_ONLY} {LIVE_NEEDS_KEY} See the <a href="https://github.com/Abhinawap/double-take#run-it" className="underline underline-offset-4">README</a>,
            or <Link href="/check?run=1" className="underline underline-offset-4">go back to the saved runs</Link>.
          </p>
        )}
        <form className="mt-3 flex items-center gap-2 border-y border-rule px-1 focus-within:bg-subtle" action={(data) => { ask(String(data.get("q"))); }}>
          <label htmlFor="live-q" className="text-muted text-base sm:text-xl">Ask:</label>
          <input id="live-q" name="q" autoFocus={hasKey} disabled={!hasKey} maxLength={500} placeholder="a factual course question" aria-describedby="live-eg"
            className="min-h-16 min-w-0 flex-1 bg-transparent text-base sm:text-xl focus-visible:outline-none placeholder:text-muted disabled:cursor-not-allowed" />
          <AskKey disabled={busy || !hasKey} />
        </form>
        <p id="live-eg" className="mt-3 text-sm">e.g. “Why does Norman's model have five stages?” {LEADING_HINT}</p>
        <p className="mt-1 text-sm text-muted">{SCOPE}</p>
        <p className="mt-10 text-xs text-muted">Runs the shipped Python check with the server's own key. Nothing is saved.</p>
      </main>
    </div>
  );
}

export function CheckClient({ replays, hasKey }: { replays: Replay[]; hasKey: boolean }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const live = useLive();
  const isLive = params.get("mode") === "live";

  const saved = replays.find((x) => x.id === params.get("run")) ?? replays[0];
  const savedStep = useReplayProgress(saved);
  const setSaved = (id: string) => {
    const next = new URLSearchParams(params);
    next.set("run", id);
    router.push(`${pathname}?${next}`, { scroll: false }); // push, so Back returns to the previous run
  };
  const liveR = live.runs.find((x) => x.id === live.sel) ?? live.runs.at(-1);

  return (
    <>
      {!isLive ? (
        <ChatView runs={replays} r={saved} setRun={setSaved} step={savedStep} mode={{ kind: "saved", hasKey }} />
      ) : liveR ? (
        <ChatView runs={live.runs} r={liveR} setRun={live.setSel} step={liveR.rec || liveR.error ? null : live.step} mode={{ kind: "live", ask: live.ask, busy: !!live.step }} />
      ) : (
        <LiveStart ask={live.ask} busy={!!live.step} hasKey={hasKey} />
      )}
    </>
  );
}
