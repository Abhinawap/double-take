// Landing page. Copy comes from ../landing.copy.md (pattern: product-demo-features); evidence trail lives there.
// Visual language after Systems Studio's Das Programm: editorial grid, hairline rows, square corners, sparing orange.
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { loadSavedRuns } from "@/lib/runs";
import { HEADLINE } from "@/lib/copy";
import { Wordmark } from "@/components/shared";

const CTA = "/check?run=1";
const LIVE = "/check?mode=live";
const REPO = "https://github.com/Abhinawap/double-take";

const steps = [
  { h: "It spots a leading question", p: "If your question presupposes or suggests an answer, the model writes a neutral version." },
  { h: "It answers both", p: "Your answer waits until the comparison is done, so a wrong one can't anchor you first." },
  { h: "It compares the main claims", p: "A judge pulls out each answer's main claim and calls them the same or different." },
  { h: "It shows both, or gets out of the way", p: "Different: both answers side by side, neither marked right. Same: your answer, no badge." },
];

function Ctas() {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <Link href={CTA} className="inline-flex min-h-12 items-center gap-3 bg-ink px-5 text-bg transition-opacity hover:opacity-85">
        Try a saved run <ArrowRight aria-hidden className="size-4" />
      </Link>
      <Link href={LIVE} className="inline-flex min-h-12 items-center gap-2 underline-offset-[6px] hover:underline">
        <span aria-hidden className="size-2 rounded-full bg-go" /> Live demo <span className="text-muted">(needs a key)</span>
      </Link>
    </div>
  );
}

function Meta({ k, v }: { k: string; v: string }) {
  return <div><dt className="text-muted">{k}:</dt><dd>{v}</dd></div>;
}

export default async function Home() {
  const runs = await loadSavedRuns();
  const norman = runs[0].rec;
  return (
    <>
      <header className="border-b border-rule">
        <div className="flex items-center justify-between px-4 sm:px-6">
          <Wordmark className="text-lg min-h-12 inline-flex items-center" />
          <nav className="flex gap-5">
            <Link href={CTA} className="min-h-12 inline-flex items-center hover:underline underline-offset-[6px]">Saved runs</Link>
            <a href={REPO} className="min-h-12 inline-flex items-center hover:underline underline-offset-[6px]">GitHub</a>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <section className="grid gap-8 border-b border-rule py-12 sm:py-20 lg:grid-cols-[12rem_1fr]">
          <dl className="order-2 space-y-3 text-sm lg:order-1">
            <Meta k="Project" v="IIS Assignment 2" />
            <Meta k="Model" v={norman.model.replace(/^.*\//, "")} />
            <Meta k="Saved runs" v={String(runs.length)} />
          </dl>
          <div className="order-1 lg:order-2">
            <h1 className="text-4xl sm:text-6xl lg:text-7xl tracking-tight leading-[1.02] text-balance">
              Your wording shouldn't change the answer. Sometimes it does.
            </h1>
            <p className="mt-8 max-w-2xl text-lg text-muted text-pretty">
              Ask a course question. If it suggests its own answer, Double Take asks a neutral version too and shows you when the two answers disagree.
            </p>
            <div className="mt-8"><Ctas /></div>
          </div>
        </section>

        {/* Record card, like a Das Programm object sheet: the Norman run, rendered from its record. */}
        <figure className="py-12 sm:py-16">
          <div className="border border-rule">
            <div className="flex items-center justify-between border-b border-rule px-4 min-h-11 text-sm">
              <span>Saved run 1 <span className="text-muted">● Norman, false premise</span></span>
              <span className="flex items-center gap-2"><span aria-hidden className="size-2 rounded-full bg-signal" />Unstable</span>
            </div>
            <p className="border-b border-rule px-4 py-3"><span className="text-muted">You asked:</span> {norman.question}</p>
            <p className="flex items-start gap-3 border-b border-rule px-4 py-4 text-lg leading-snug">
              <span aria-hidden className="mt-2 size-2.5 shrink-0 rounded-full bg-signal" />{HEADLINE}
            </p>
            <div className="grid md:grid-cols-2 md:divide-x divide-rule">
              {[["As asked", norman.question, norman.claim_asked], ["Asked neutrally", norman.neutral, norman.claim_neutral]].map(([l, q, c], i) => (
                <div key={l} className={`px-4 py-4 ${i ? "border-t border-rule md:border-t-0" : ""}`}>
                  <p className="text-sm"><span className="text-muted">{l}:</span> {q}</p>
                  <p className="mt-3 text-lg leading-snug">{c}</p>
                </div>
              ))}
            </div>
          </div>
          <figcaption className="mt-3 text-sm text-muted">
            A saved run, rendered from its record. “Five” as asked, “seven” asked neutrally. The model has seven.
          </figcaption>
        </figure>

        <section className="grid gap-8 border-t border-rule py-12 sm:py-16 lg:grid-cols-[12rem_1fr]">
          <h2 className="text-muted">How it works</h2>
          <ol className="border-t border-rule">
            {steps.map(({ h, p }, i) => (
              <li key={h} className="grid gap-1 border-b border-rule py-4 sm:grid-cols-[3rem_16rem_1fr] sm:gap-4">
                <span className="font-mono text-sm text-muted">0{i + 1}</span>
                <h3>{h}</h3>
                <p className="text-muted">{p}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-8 border-t border-rule py-12 sm:py-16 lg:grid-cols-[12rem_1fr]">
          <h2 className="text-muted">Same question</h2>
          <dl className="border-t border-rule">
            <div className="grid gap-1 border-b border-rule py-4 sm:grid-cols-[10rem_1fr]">
              <dt className="text-muted">Plain assistant:</dt><dd>One fluent answer explaining why there are five stages.</dd>
            </div>
            <div className="grid gap-1 border-b border-rule py-4 sm:grid-cols-[10rem_1fr]">
              <dt className="text-muted">Double Take:</dt><dd>“I gave two different answers to this, so don't take either as confirmed.” Then both, side by side.</dd>
            </div>
          </dl>
        </section>

        <section className="grid gap-8 border-t border-rule py-12 sm:py-16 lg:grid-cols-[12rem_1fr]">
          <h2 className="text-muted">What the evaluation found</h2>
          <div>
            <dl className="border-t border-rule">
              {[
                ["False-premise questions warned", "9/12", "No false alarms. Missed 3: two rewrites dropped the premise, and once both answers were wrong the same way."],
                ["True-premise questions left silent", "7/12", "5 students whose premise was right were still warned."],
              ].map(([k, n, note]) => (
                <div key={k} className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 border-b border-rule py-4">
                  <dt>{k}</dt>
                  <dd className="text-4xl sm:text-5xl tracking-tight tabular-nums">{n}</dd>
                  <p className="col-span-2 mt-1 text-sm text-muted text-pretty">{note}</p>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm text-muted">12 items each ● one model (gpt-oss-120b) ● prompts frozen before any result</p>
          </div>
        </section>

        <section className="border-t border-rule py-16 sm:py-24">
          <h2 className="text-3xl sm:text-5xl tracking-tight">See it on eight saved runs</h2>
          <p className="mt-4 text-muted">Warnings, silent agreements and misses, recorded from the shipped code. No key needed.</p>
          <div className="mt-8"><Ctas /></div>
        </section>
      </main>

      <footer className="border-t border-rule">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 text-sm text-muted sm:px-6">
          <Wordmark />
          <a href={REPO} className="min-h-11 inline-flex items-center hover:text-ink">Source on GitHub</a>
        </div>
      </footer>
    </>
  );
}
