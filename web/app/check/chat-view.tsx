"use client";
// The chat thread (variant B, chosen 2026-11-30), styled after Das Programm: hairline rows, + / − to open.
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
  const branches = [
    { label: "As you asked", q: rec.question, claim: rec.claim_asked, ans: rec.answer },
    { label: "Asked neutrally", q: rec.neutral, claim: rec.claim_neutral, ans: rec.neutral_answer },
  ];
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-rule bg-bg">
        <div className="flex items-center justify-between px-4 sm:px-6">
          <Wordmark className="text-lg" />
          <ModeNav />
        </div>
      </header>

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

      <footer className="sticky bottom-0 border-t border-rule bg-bg">
        <div className="mx-auto max-w-2xl px-4">
          <ul aria-label={ask ? "Your questions" : "Saved questions"} className="flex gap-x-1 overflow-x-auto border-b border-soft py-1 text-sm">
            {runs.map((x, i) => (
              <li key={x.id} className="flex shrink-0 items-center">
                {i > 0 && <span aria-hidden className="mx-2 text-[8px] text-muted">●</span>}
                <button onClick={() => setRun(x.id)} aria-pressed={x.id === r.id} title={x.label}
                  className="min-h-11 max-w-56 truncate cursor-pointer text-muted hover:text-ink aria-pressed:text-ink aria-pressed:underline aria-pressed:decoration-signal aria-pressed:decoration-2 aria-pressed:underline-offset-[6px]">
                  {x.rec.question}
                </button>
              </li>
            ))}
          </ul>
          <form onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget; ask?.(String(new FormData(f).get("q"))); f.reset(); }}
            className="flex items-center gap-2 border-b border-rule px-1 focus-within:bg-subtle">
            <label htmlFor="ask" className="text-muted">Ask:</label>
            <input id="ask" name="q" disabled={!ask} maxLength={500}
              placeholder={ask ? "a question about the course" : "switch to Live to ask your own"}
              className="min-h-12 min-w-0 flex-1 bg-transparent text-base focus-visible:outline-none placeholder:text-muted disabled:cursor-not-allowed" />
            <AskKey disabled={!ask || busy} />
          </form>
          <p className="py-3 text-xs text-muted">{SCOPE}</p>
        </div>
      </footer>
    </div>
  );
}
