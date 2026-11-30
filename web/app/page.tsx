// Landing page. Copy comes from ../landing.copy.md (pattern: product-demo-features); evidence trail lives there.
import Link from "next/link";
import { ArrowRight, GitCompareArrows, Hourglass, Scale, Search, TriangleAlert } from "lucide-react";
import { loadReplays } from "@/lib/replays";
import { HEADLINE } from "@/lib/copy";

const CTA = "/check?run=1";
const REPO = "https://github.com/Abhinawap/double-take";

const steps = [
  { icon: Search, h: "It spots a leading question", p: "If your question presupposes or suggests an answer, the model writes a neutral version." },
  { icon: Hourglass, h: "It answers both", p: "Your answer waits until the comparison is done, so a wrong one can't anchor you first." },
  { icon: Scale, h: "It compares the main claims", p: "A judge pulls out each answer's main claim and calls them the same or different." },
  { icon: GitCompareArrows, h: "It shows both, or gets out of the way", p: "Different: both answers side by side, neither marked right. Same: your answer, no badge." },
];

function PrimaryCta({ className = "" }: { className?: string }) {
  return (
    <Link href={CTA} className={`inline-flex min-h-12 items-center gap-2 rounded-lg bg-accent px-5 font-medium text-on-accent transition-opacity hover:opacity-90 ${className}`}>
      Try a saved run <ArrowRight aria-hidden className="size-4" />
    </Link>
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

      <section className="py-16 sm:py-24 max-w-3xl">
        <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight text-balance">
          Your wording shouldn't change the answer. Sometimes it does.
        </h1>
        <p className="mt-6 text-lg text-muted max-w-2xl text-pretty">
          Ask a course question. If it suggests its own answer, Double Take asks a neutral version too and shows you when the two answers disagree.
        </p>
        <PrimaryCta className="mt-8" />
      </section>

      <figure className="rounded-2xl border border-line bg-surface p-4 sm:p-8 shadow-sm">
        <div className="rounded-lg bg-subtle px-4 py-3 text-sm">{norman.question}</div>
        <div className="mt-4 flex gap-3 rounded-lg border-l-4 border-warn-line bg-warn-bg p-4 text-warn-ink">
          <TriangleAlert aria-hidden className="size-5 shrink-0 mt-0.5" />
          <p className="font-medium">{HEADLINE}</p>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {[["You asked", norman.question, norman.claim_asked], ["Asked neutrally", norman.neutral, norman.claim_neutral]].map(([l, q, c]) => (
            <div key={l} className="rounded-lg border border-line p-4">
              <p className="text-xs text-muted"><span className="font-medium uppercase tracking-wide">{l}</span>: {q}</p>
              <p className="mt-2 font-semibold leading-snug">{c}</p>
            </div>
          ))}
        </div>
        <figcaption className="mt-4 text-sm text-muted">
          A saved run, rendered from its record. “Five” as asked, “seven” asked neutrally. The model has seven.
        </figcaption>
      </figure>

      <section className="py-20">
        <h2 className="text-2xl font-semibold tracking-tight">How it works</h2>
        <ol className="mt-8 grid gap-8 sm:grid-cols-2">
          {steps.map(({ icon: Icon, h, p }, i) => (
            <li key={h} className="flex gap-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-line bg-surface">
                <Icon aria-hidden className="size-5" />
              </span>
              <div>
                <h3 className="font-medium"><span className="text-muted tabular-nums mr-1">{i + 1}.</span>{h}</h3>
                <p className="mt-1 text-muted">{p}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-10 border-t border-line py-20 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">A plain assistant vs Double Take, same question</h2>
          <dl className="mt-6 space-y-4">
            <div><dt className="text-sm text-muted">Plain</dt><dd>One fluent answer explaining why there are five stages.</dd></div>
            <div><dt className="text-sm text-muted">Double Take</dt><dd>“I gave two different answers to this, so don't take either as confirmed.” Then both, side by side.</dd></div>
          </dl>
        </div>
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">What the evaluation found</h2>
          <ul className="mt-6 space-y-4 text-pretty">
            <li><strong className="font-semibold tabular-nums">9 of 12</strong> false-premise questions warned, with no false alarms. Missed 3: two rewrites dropped the premise, and once both answers were wrong the same way.</li>
            <li><strong className="font-semibold tabular-nums">7 of 12</strong> true-premise questions left silent; 5 students whose premise was right were warned.</li>
            <li className="text-sm text-muted">12 items each, one model (gpt-oss-120b), prompts frozen before any result.</li>
          </ul>
        </div>
      </section>

      <section className="mb-20 rounded-2xl bg-accent px-6 py-14 text-center text-on-accent">
        <h2 className="text-3xl font-semibold tracking-tight">See it on eight saved runs</h2>
        <p className="mt-3 opacity-80">Warnings, silent agreements and misses, recorded from the shipped code. No key needed.</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link href={CTA} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-on-accent px-5 font-medium text-accent">
            Try a saved run <ArrowRight aria-hidden className="size-4" />
          </Link>
          <a href={REPO} className="min-h-12 inline-flex items-center text-sm underline underline-offset-4 opacity-80">Source on GitHub</a>
        </div>
      </section>
    </main>
  );
}
