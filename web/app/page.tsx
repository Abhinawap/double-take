// Landing page. Copy comes from ../landing.copy.md (pattern: product-demo-features); evidence trail lives there.
// Visual language: Braun / Dieter Rams. Warm greys, charcoal, round keys, orange only for the warning.
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { loadReplays } from "@/lib/replays";
import { HEADLINE } from "@/lib/copy";

const CTA = "/check?run=1";
const LIVE = "/check?mode=live";
const REPO = "https://github.com/Abhinawap/double-take";

const steps = [
  { h: "It spots a leading question", p: "If your question presupposes or suggests an answer, the model writes a neutral version." },
  { h: "It answers both", p: "Your answer waits until the comparison is done, so a wrong one can't anchor you first." },
  { h: "It compares the main claims", p: "A judge pulls out each answer's main claim and calls them the same or different." },
  { h: "It shows both, or gets out of the way", p: "Different: both answers side by side, neither marked right. Same: your answer, no badge." },
];

function Ctas({ inverse = false }: { inverse?: boolean }) {
  const primary = inverse ? "bg-on-accent text-accent" : "bg-accent text-on-accent";
  const ring = inverse ? "border-on-accent/30 text-on-accent" : "border-line text-ink bg-surface";
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link href={CTA} className={`inline-flex min-h-12 items-center gap-2 rounded-full px-6 font-medium transition-opacity hover:opacity-85 ${primary}`}>
        Try a saved run <ArrowRight aria-hidden className="size-4" />
      </Link>
      <Link href={LIVE} className={`inline-flex min-h-12 items-center gap-2 rounded-full border px-5 text-sm font-medium ${ring}`}>
        <span aria-hidden className="size-2 rounded-full bg-go" /> Live demo <span className="opacity-60">(needs a key)</span>
      </Link>
    </div>
  );
}

export default async function Home() {
  const norman = (await loadReplays())[0].rec;
  return (
    <main className="mx-auto w-full max-w-5xl px-4">
      <nav className="flex items-center justify-between py-5">
        <span className="font-semibold tracking-tight">Double Take</span>
        <a href={REPO} className="text-sm text-muted hover:text-ink min-h-11 inline-flex items-center">GitHub</a>
      </nav>

      <section className="grid gap-10 py-14 sm:py-20 md:grid-cols-[1fr_auto] md:items-end">
        <div className="max-w-3xl">
          <p className="label">A study assistant check</p>
          <h1 className="mt-4 text-4xl sm:text-6xl font-semibold tracking-tight text-balance">
            Your wording shouldn't change the answer. Sometimes it does.
          </h1>
          <p className="mt-6 text-lg text-muted max-w-2xl text-pretty">
            Ask a course question. If it suggests its own answer, Double Take asks a neutral version too and shows you when the two answers disagree.
          </p>
          <div className="mt-8"><Ctas /></div>
        </div>
        <div aria-hidden className="hidden md:block size-40 rounded-full grille" />
      </section>

      {/* Device panel: the Norman run, rendered from its record. */}
      <figure className="rounded-[32px] border border-line bg-surface p-3 sm:p-4 shadow-[0_1px_0_rgba(0,0,0,0.04)]">
        <div className="flex items-center justify-between rounded-[24px] bg-subtle px-5 py-3">
          <span className="label">Saved run 01</span>
          <span aria-hidden className="h-3 w-24 rounded-full grille" />
          <span className="flex items-center gap-2 label"><span className="size-2 rounded-full bg-warn-line" />Unstable</span>
        </div>
        <div className="p-3 sm:p-5">
          <p className="label">You asked</p>
          <p className="mt-1 text-lg font-medium">{norman.question}</p>
          <div className="mt-5 flex items-start gap-3 rounded-2xl bg-warn-bg p-4 text-warn-ink">
            <span aria-hidden className="mt-1 size-3 shrink-0 rounded-full bg-warn-line" />
            <p className="font-medium">{HEADLINE}</p>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {[["As asked", norman.question, norman.claim_asked], ["Asked neutrally", norman.neutral, norman.claim_neutral]].map(([l, q, c]) => (
              <div key={l} className="rounded-2xl border border-line bg-bg p-4">
                <p className="label">{l}</p>
                <p className="mt-1 text-xs text-muted">{q}</p>
                <p className="mt-3 font-semibold leading-snug">{c}</p>
              </div>
            ))}
          </div>
        </div>
        <figcaption className="px-3 pb-3 sm:px-5 sm:pb-4 text-sm text-muted">
          A saved run, rendered from its record. “Five” as asked, “seven” asked neutrally. The model has seven.
        </figcaption>
      </figure>

      <section className="py-20">
        <h2 className="text-2xl font-semibold tracking-tight">How it works</h2>
        <ol className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {steps.map(({ h, p }, i) => (
            <li key={h} className="flex gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface font-mono text-sm shadow-[inset_0_-2px_0_var(--line)]">
                {i + 1}
              </span>
              <div>
                <h3 className="font-medium">{h}</h3>
                <p className="mt-1 text-muted">{p}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-12 border-t border-line py-20 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">A plain assistant vs Double Take, same question</h2>
          <dl className="mt-8 space-y-6">
            <div><dt className="label">Plain</dt><dd className="mt-1">One fluent answer explaining why there are five stages.</dd></div>
            <div><dt className="label">Double Take</dt><dd className="mt-1">“I gave two different answers to this, so don't take either as confirmed.” Then both, side by side.</dd></div>
          </dl>
        </div>
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">What the evaluation found</h2>
          <dl className="mt-8 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-line bg-surface p-4">
              <dt className="label">False premise warned</dt>
              <dd className="mt-2 font-mono text-3xl tabular-nums">9<span className="text-muted">/12</span></dd>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-4">
              <dt className="label">True premise silent</dt>
              <dd className="mt-2 font-mono text-3xl tabular-nums">7<span className="text-muted">/12</span></dd>
            </div>
          </dl>
          <ul className="mt-5 space-y-3 text-pretty">
            <li>No false alarms on the false-premise set. Missed 3: two rewrites dropped the premise, and once both answers were wrong the same way.</li>
            <li>5 students whose premise was right were still warned.</li>
            <li className="text-sm text-muted">12 items each, one model (gpt-oss-120b), prompts frozen before any result.</li>
          </ul>
        </div>
      </section>

      <section className="mb-20 rounded-[32px] bg-accent px-6 py-14 text-on-accent">
        <div className="mx-auto max-w-xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight">See it on eight saved runs</h2>
          <p className="mt-3 opacity-75">Warnings, silent agreements and misses, recorded from the shipped code. No key needed.</p>
          <div className="mt-8 flex justify-center"><Ctas inverse /></div>
          <a href={REPO} className="mt-6 inline-flex min-h-11 items-center text-sm underline underline-offset-4 opacity-75">Source on GitHub</a>
        </div>
      </section>
    </main>
  );
}
