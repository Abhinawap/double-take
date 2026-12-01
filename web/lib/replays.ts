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
/** Both claims from one template, the span that differs in each (both or neither), and the topic. Absent on failure. */
export type Frame = {
  version: string;
  claim_asked?: string;
  claim_neutral?: string;
  span_asked?: string | null;
  span_neutral?: string | null;
  topic?: string;
  failure?: string;
};
export type Replay = { id: string; label: string; rec: Rec };

const DIR = path.join(process.cwd(), "..", "replays");

export async function loadReplays(): Promise<Replay[]> {
  "use cache";
  const files = (await readdir(DIR)).filter((f) => f.endsWith(".json")).sort();
  return Promise.all(
    files.map(async (f) => {
      const stem = f.replace(/\.json$/, "");
      const [id, ...rest] = stem.split(" ");
      return { id, label: rest.join(" "), rec: JSON.parse(await readFile(path.join(DIR, f), "utf8")) };
    }),
  );
}
