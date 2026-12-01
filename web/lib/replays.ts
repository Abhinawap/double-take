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
  live?: boolean; // set client-side for live runs
};
/** Both claims from one template and the span that differs in each (both or neither), absent on failure.
 *  Exactly one of `topic` or `topic_dropped` (why the check line names no topic); a valid topic survives a failure. */
export type Frame = {
  version: string;
  claim_asked?: string;
  claim_neutral?: string;
  span_asked?: string | null;
  span_neutral?: string | null;
  topic?: string;
  topic_dropped?: string;
  failure?: string;
};
export type Replay = { id: string; rec: Rec };

const DIR = path.join(process.cwd(), "..", "replays");

export async function loadReplays(): Promise<Replay[]> {
  "use cache";
  const files = (await readdir(DIR)).filter((f) => f.endsWith(".json")).sort();
  return Promise.all(
    files.map(async (f) => {
      const id = f.replace(/\.json$/, "").split(" ")[0];
      return { id, rec: JSON.parse(await readFile(path.join(DIR, f), "utf8")) };
    }),
  );
}
