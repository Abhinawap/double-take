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
  error?: string; // live runs only: the model call failed, so there is no answer
};
/** Both claims from one template and the span that differs in each (both or neither), absent on failure. */
export type Frame = {
  version: string;
  claim_asked?: string;
  claim_neutral?: string;
  span_asked?: string | null;
  span_neutral?: string | null;
  topic?: string; // f3 frames only (replays 1 and 3); never shown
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
