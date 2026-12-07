"use client";
// The instability warning: both framed claims with the differing term marked, both full answers behind buttons,
// then the check line. It keeps the UI invariants in ../../../CODING_STANDARDS.md.
import { useId, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Md } from "@/components/shared";
import type { Rec } from "@/lib/replays";
import { CHECK_LINE, HEADLINE, NEITHER, NOTED, WHICH_MATCHED } from "@/lib/copy";

// First person, without "Check your notes or slides.": the check line under the claims replaces it
const BANNER = HEADLINE.slice(0, HEADLINE.indexOf(".") + 1);
// ADR-0002's sentence only: the check line above already sends them to their notes
const NEITHER_FIRST = NEITHER.slice(0, NEITHER.indexOf(".") + 1);

export function Warning({ rec }: { rec: Rec }) {
  const f = rec.frame;
  const framed = !!(f?.claim_asked && f.claim_neutral);
  const a = (framed ? f!.claim_asked : rec.claim_asked) ?? "", b = (framed ? f!.claim_neutral : rec.claim_neutral) ?? "";
  // both or neither: one marked claim alone would favour it
  const marked = framed && !!f!.span_asked && !!f!.span_neutral && a.includes(f!.span_asked!) && b.includes(f!.span_neutral!);
  const answers = [
    { n: 1, label: "as you asked", asked: "You asked", q: rec.question, claim: a, span: marked ? f!.span_asked : null, ans: rec.answer },
    { n: 2, label: "asked neutrally", asked: "Asked neutrally", q: rec.neutral, claim: b, span: marked ? f!.span_neutral : null, ans: rec.neutral_answer },
  ];
  return (
    <section aria-label="Instability warning">
      <h2 className="flex items-start gap-3 border-t-2 border-signal pt-4 text-2xl font-medium leading-snug tracking-tight text-balance">
        <span aria-hidden className="mt-3 size-2.5 shrink-0 rounded-full bg-signal" />{BANNER}
      </h2>
      <div className="mt-5 space-y-5">
        {answers.map((x) => (
          <div key={x.n}>
            <p className="text-sm text-muted">Answer {x.n} ({x.label})</p>
            <p className="mt-1 leading-snug"><Claim text={x.claim} span={x.span} /></p>
          </div>
        ))}
      </div>
      {/* After both claims, so an open full answer never pushes the second claim off screen */}
      <div className="mt-3">
        {answers.map((x) => <FullAnswer key={x.n} n={x.n} asked={x.asked} q={x.q ?? ""} ans={x.ans ?? ""} />)}
      </div>
      <p className="mt-5 border-t border-rule pt-4">{CHECK_LINE}</p>
      <WhichMatched />
      <p className="mt-5 text-sm text-muted">{NEITHER_FIRST}</p>
    </section>
  );
}

/** The whole sentence, with only the differing term marked: heavier weight, underline and a tint, so it never relies on colour. */
function Claim({ text, span }: { text: string; span?: string | null }) {
  const i = span ? text.indexOf(span) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-subtle px-0.5 font-semibold text-ink underline decoration-2 underline-offset-4">{span}</mark>
      {text.slice(i + span!.length)}
    </>
  );
}

/** Opens and closes on its own, so both can be open at once. The question it answered sits at the top. */
function FullAnswer({ n, asked, q, ans }: { n: number; asked: string; q: string; ans: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="mt-1">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm underline underline-offset-4 hover:bg-subtle">
        Full answer {n}{open ? <Minus aria-hidden className="size-4" /> : <Plus aria-hidden className="size-4" />}
      </button>
      <div id={id} hidden={!open} className="border-l border-rule pb-2 pl-4">
        <p className="text-sm"><span className="text-muted">{asked}:</span> {q}</p>
        <Md className="mt-2">{ans}</Md>
      </div>
    </div>
  );
}

/** Records the tap and says thanks; it never reveals which answer is right. */
function WhichMatched() {
  const [pick, setPick] = useState<string>(); // ponytail: kept in this view only; send it to a store if the answers are wanted
  if (pick) return <p role="status" className="mt-4 text-sm">{NOTED}: {pick}.</p>;
  return (
    <div role="group" aria-label={WHICH_MATCHED} className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
      <span className="text-sm">{WHICH_MATCHED}</span>
      {["Answer 1", "Answer 2", "Neither"].map((x) => (
        <button key={x} type="button" onClick={() => setPick(x)} className="min-h-11 cursor-pointer border border-rule px-3 text-sm hover:bg-subtle">{x}</button>
      ))}
    </div>
  );
}
