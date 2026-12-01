"use client";
import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { AskKey, ModeNav, Wordmark, useReplayProgress } from "@/components/shared";
import { SCOPE, STEPS } from "@/lib/copy";
import type { Rec, Replay } from "@/lib/replays";
import { ChatView } from "./chat-view";

/** Live runs: in memory for this tab only (no persistence, by design for a prototype). */
function useLive() {
  const [runs, setRuns] = useState<Replay[]>([]);
  const [sel, setSel] = useState<string>();
  const [step, setStep] = useState<string | null>(null);
  const [error, setError] = useState<{ q: string; msg: string } | null>(null);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || step) return;
    const id = String(runs.length + 1);
    const pending: Rec = { question: q, model: "", temperature: 0, top_p: 0, prompt_version: "", date: "", outcome: "answer", answer: "", live: true };
    setRuns((rs) => [...rs, { id, label: q, rec: pending }]);
    setSel(id);
    setError(null);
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
          if (msg.rec) rec = { ...msg.rec, live: true };
        }
      }
      if (!rec) throw new Error("The check ended without a result.");
      setRuns((rs) => rs.map((x) => (x.id === id ? { ...x, rec: rec! } : x)));
    } catch (e) {
      // API or network failure: say so, show nothing, offer a retry (as app.py does)
      setRuns((rs) => rs.filter((x) => x.id !== id));
      setSel(undefined);
      setError({ q, msg: e instanceof Error ? e.message : String(e) });
    } finally {
      setStep(null);
    }
  }
  return { runs, sel, setSel, step, error, setError, ask };
}

function LiveError({ error, retry, dismiss }: { error: { q: string; msg: string }; retry: () => void; dismiss: () => void }) {
  return (
    <div role="alert" className="fixed inset-x-0 top-0 z-40 border-b-2 border-signal bg-bg">
      <div className="mx-auto flex max-w-2xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-sm">
        <p className="flex-1">The model call failed, so nothing is shown. <span className="font-mono text-xs text-muted break-words">({error.msg})</span></p>
        <button onClick={retry} className="min-h-11 underline underline-offset-4 cursor-pointer">Try again</button>
        <button onClick={dismiss} aria-label="Dismiss" className="grid size-11 place-items-center cursor-pointer hover:bg-subtle"><X className="size-4" /></button>
      </div>
    </div>
  );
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
            Live mode is off: this server has no <code className="font-mono text-xs">LLM_API_KEY</code>, so it can't call the model.
            Start it with <code className="font-mono text-xs">LLM_API_KEY=… pnpm --dir web dev</code>, or use the saved runs.
          </p>
        )}
        <form className="mt-3 flex items-center gap-2 border-y border-rule px-1 focus-within:bg-subtle" onSubmit={(e) => { e.preventDefault(); ask(String(new FormData(e.currentTarget).get("q"))); }}>
          <label htmlFor="live-q" className="text-muted text-base sm:text-xl">Ask:</label>
          <input id="live-q" name="q" autoFocus={hasKey} disabled={!hasKey} maxLength={500} placeholder="a factual course question" aria-describedby="live-eg"
            className="min-h-16 min-w-0 flex-1 bg-transparent text-base sm:text-xl focus-visible:outline-none placeholder:text-muted disabled:cursor-not-allowed" />
          <AskKey disabled={busy || !hasKey} />
        </form>
        <p id="live-eg" className="mt-3 text-sm">e.g. “How many stages are in Norman's action cycle?”</p>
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
    router.replace(`${pathname}?${next}`, { scroll: false });
  };
  const liveR = live.runs.find((x) => x.id === live.sel) ?? live.runs.at(-1);

  return (
    <>
      {!isLive ? (
        <ChatView runs={replays} r={saved} setRun={setSaved} step={savedStep} />
      ) : liveR ? (
        <ChatView runs={live.runs} r={liveR} setRun={live.setSel} step={liveR.rec.date ? null : live.step} ask={live.ask} busy={!!live.step} />
      ) : (
        <LiveStart ask={live.ask} busy={!!live.step} hasKey={hasKey} />
      )}
      {isLive && live.error && <LiveError error={live.error} retry={() => live.ask(live.error!.q)} dismiss={() => live.setError(null)} />}
    </>
  );
}
