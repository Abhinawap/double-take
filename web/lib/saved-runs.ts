import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

// Shape written by stability.check() in ../stability.py. The Python core stays the source of truth.
export type Outcome = "answer" | "agree" | "warn" | "check_failed";
export type Rec = {
  question: string;
  model: string;
  temperature: number;
  top_p: number;
  prompt_version: string;
  date: string;
  outcome: Outcome;
  answer: string;
  leading?: boolean;
  neutral?: string;
  neutral_answer?: string;
  claim_asked?: string;
  claim_neutral?: string;
  failure?: string;
  truth?: string | null;
  frame?: Frame; // warnings only: stability.frame()
};
/** stability.frame(): both claims from one template and the term that differs in each (both or neither), or why it failed. */
export type Frame = { version: string } & (
  | { claim_asked: string; claim_neutral: string; span_asked: string; span_neutral: string }
  | { claim_asked: string; claim_neutral: string; span_asked: null; span_neutral: null }
  | { failure: string }
);
/** The author's hand grading of a saved run, read from its filename, e.g. "False premise" and "Miss (rewrite drift)". */
export type Grade = { premise: string; result: string };
export type SavedRun = { id: string; question: string; rec: Rec; grade?: Grade };

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** "1 Norman, false premise (miss, rewrite drift)" -> { premise: "False premise", result: "Miss (rewrite drift)" }. */
export function gradeFromName(name: string): Grade | undefined {
  const m = name.match(/,\s*([^,(]+?)\s*\(([^)]+)\)$/);
  if (!m) return undefined;
  const [head, ...rest] = m[2].split(/,\s*/);
  const result = head === "warning" ? "Instability warning" : cap(head);
  return { premise: cap(m[1]), result: rest.length ? `${result} (${rest.join(", ")})` : result };
}

const DIR = path.join(process.cwd(), "..", "replays");

export async function loadSavedRuns(): Promise<SavedRun[]> {
  "use cache";
  const files = (await readdir(DIR)).filter((f) => f.endsWith(".json")).sort();
  return Promise.all(
    files.map(async (f) => {
      const name = f.replace(/\.json$/, "");
      const rec: Rec = JSON.parse(await readFile(path.join(DIR, f), "utf8"));
      return { id: name.split(" ")[0], question: rec.question, rec, grade: gradeFromName(name) };
    }),
  );
}
