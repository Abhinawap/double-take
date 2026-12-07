// What the check did, for the marker: never shown to a student.
import { Row } from "@/components/shared";
import type { Grade, Outcome, Rec } from "@/lib/saved-runs";

/** stability.check()'s outcome codes in GLOSSARY.md terms: the judge's verdict alone, and what the student saw. */
const OUTCOME: Record<Outcome, { judge: string; shown: string }> = {
  answer: { judge: "not run", shown: "Not leading → answer shown" },
  agree: { judge: "same main claim", shown: "Same main claim → answer shown" },
  warn: { judge: "different main claims", shown: "Disagreement → instability warning" },
  check_failed: { judge: "check failed", shown: "Check failed → answer shown with a failure line" },
};

export function BehindTheCheck({ rec, live }: { rec: Rec; live: boolean }) {
  const rows: [string, string | undefined | null][] = [
    ["Leading", rec.leading === undefined ? undefined : rec.leading ? "yes" : "no"],
    ["Neutral version", rec.neutral],
    // The judge's lines, before stability.frame() aligns them for the warning, so they can read differently
    ["Judge's main claim, as asked (before framing)", rec.claim_asked],
    ["Judge's main claim, neutral (before framing)", rec.claim_neutral],
    ["Outcome", OUTCOME[rec.outcome].shown],
    ["Known answer", rec.truth],
    ["Check failure", rec.failure],
  ];
  return (
    <Row title={<>Behind the check <span className="text-muted">(not shown to a student)</span></>}>
      <dl className="divide-y divide-soft text-sm">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="grid gap-1 py-2 sm:grid-cols-[11rem_1fr]">
            <dt className="text-muted">{k}:</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="pt-2"><Provenance rec={rec} live={live} /></div>
    </Row>
  );
}

/** Saved runs only: what the check did and how the run was graded, for the marker. A student never sees this line. */
export function EvaluatorStrip({ rec, grade }: { rec: Rec; grade?: Grade }) {
  const parts = rec.leading
    ? ["Leading: yes", `Judge: ${OUTCOME[rec.outcome].judge}`, rec.truth && `Known answer: ${rec.truth.replace(/\.$/, "")}`, grade && `Graded: ${grade.result}`]
    : ["Leading: no", "answered directly"];
  return (
    <p className="border-b border-soft pb-3 text-sm text-muted">
      {parts.filter(Boolean).join(" · ")} <span className="whitespace-nowrap">(not shown to a student)</span>
    </p>
  );
}

function Provenance({ rec, live }: { rec: Rec; live: boolean }) {
  return (
    <p className="font-mono text-xs text-muted">
      {live ? "Live run" : "Saved run"} ● {rec.model} ● temperature {rec.temperature} ● top-p {rec.top_p} ● prompts {rec.prompt_version} ● {rec.date}
    </p>
  );
}
