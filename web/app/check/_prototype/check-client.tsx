"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { PrototypeSwitcher } from "@/components/prototype-switcher";
import { AskKey, ModeSwitch, useReplayProgress } from "@/components/shared";
import { SCOPE, STEPS } from "@/lib/copy";
import type { Rec, Replay } from "@/lib/replays";
import { VariantA } from "./variant-a";
import { VariantB } from "./variant-b";
import { VariantC } from "./variant-c";

export type VariantProps = {
  replays: Replay[];
  r: Replay;
  setRun: (id: string) => void;
  step: string | null;
  ask?: (q: string) => void; // present in live mode
  busy?: boolean;
};

const VARIANTS = { A: "Focused side-by-side", B: "Chat thread", C: "Inspector workbench" };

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
    <div role="alert" className="fixed top-4 left-1/2 z-40 w-[min(40rem,calc(100%-2rem))] -translate-x-1/2 rounded-2xl border border-line bg-surface p-4 shadow-lg text-sm">
      <div className="flex items-start gap-3">
        <p className="flex-1">The model call failed, so nothing is shown. <span className="font-mono text-xs text-muted break-words">({error.msg})</span></p>
        <button onClick={dismiss} aria-label="Dismiss" className="grid size-8 place-items-center rounded-full hover:bg-subtle cursor-pointer"><X className="size-4" /></button>
      </div>
      <button onClick={retry} className="mt-3 min-h-10 rounded-full bg-accent px-4 text-on-accent font-medium cursor-pointer">Try again</button>
    </div>
  );
}

function LiveStart({ ask, busy }: { ask: (q: string) => void; busy: boolean }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-16">
      <div className="flex items-center justify-between">
        <Link href="/" className="font-semibold tracking-tight">Double Take</Link>
        <ModeSwitch />
      </div>
      <div className="mt-16 rounded-[28px] border border-line bg-surface p-6 sm:p-8">
        <p className="label flex items-center gap-2"><span aria-hidden className="size-2 rounded-full bg-go" />Live</p>
        <form className="mt-4 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); ask(String(new FormData(e.currentTarget).get("q"))); }}>
          <label htmlFor="live-q" className="sr-only">Question</label>
          <input id="live-q" name="q" autoFocus maxLength={500} placeholder="Ask a question about the course…"
            className="min-h-12 flex-1 rounded-full border border-line bg-bg px-5 text-base placeholder:text-muted" />
          <AskKey disabled={busy} />
        </form>
        <p className="mt-4 text-sm text-muted">{SCOPE}</p>
      </div>
      <p className="mt-4 text-center text-xs text-muted">Runs the shipped Python check with the server's own key. Nothing is saved.</p>
    </main>
  );
}

export function CheckClient({ replays }: { replays: Replay[] }) {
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
  const props: VariantProps | null = !isLive
    ? { replays, r: saved, setRun: setSaved, step: savedStep }
    : liveR
      ? { replays: live.runs, r: liveR, setRun: live.setSel, step: liveR.rec.date ? null : live.step, ask: live.ask, busy: !!live.step }
      : null;
  const v = params.get("variant") ?? "A";

  return (
    <>
      {props ? (
        <>
          {v === "A" && <VariantA {...props} />}
          {v === "B" && <VariantB {...props} />}
          {v === "C" && <VariantC {...props} />}
        </>
      ) : (
        <LiveStart ask={live.ask} busy={!!live.step} />
      )}
      {isLive && live.error && <LiveError error={live.error} retry={() => live.ask(live.error!.q)} dismiss={() => live.setError(null)} />}
      <PrototypeSwitcher variants={VARIANTS} />
    </>
  );
}
