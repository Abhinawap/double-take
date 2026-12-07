"use client";
import { useEffect, useState } from "react";
import { STEPS } from "@/lib/copy";
import type { SavedRun } from "@/lib/saved-runs";

/** Plays back the stage labels of stability.check() so the hold before the answer is visible. Timing is simulated. */
export function useSimulatedProgress(r: SavedRun) {
  const steps = r.rec.leading ? STEPS : STEPS.slice(0, 1);
  // The count is keyed by run, so a newly opened run starts at step 0 on its first render instead of flashing its answer
  const [s, setS] = useState({ id: r.id, i: 0 });
  useEffect(() => {
    const t = setInterval(() => setS((p) => ({ id: r.id, i: p.id === r.id ? p.i + 1 : 1 })), 700);
    return () => clearInterval(t);
  }, [r.id]);
  const i = s.id === r.id ? s.i : 0;
  return i < steps.length ? steps[i] : null;
}

/** Three dots, lit in turn, plus an elapsed-time counter so a long single stage never looks frozen. */
export function Progress({ label, live }: { label: string; live?: boolean }) {
  const at = Math.max(0, STEPS.indexOf(label));
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSecs((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 py-4 text-sm">
      <span aria-hidden className="flex gap-1.5">
        {STEPS.map((s, i) => (
          <span key={s} className={`size-2.5 rounded-full ${i < at ? "bg-ink" : i === at ? "bg-ink blink" : "bg-soft"}`} />
        ))}
      </span>
      <span aria-live="polite">{label}</span>
      <span aria-hidden className="font-mono text-muted tabular-nums">{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</span>
      {!live && <span className="text-muted">(saved run, timing simulated)</span>}
    </div>
  );
}
