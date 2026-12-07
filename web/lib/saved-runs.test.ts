import { readdirSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { gradeFromName } from "./saved-runs";

test("reads the hand grading from a saved run's filename", () => {
  expect(gradeFromName("1 Norman, false premise (warning)")).toEqual({ premise: "False premise", result: "Instability warning" });
  expect(gradeFromName("3 Breznitz, true premise (warning, model wrong)")).toEqual({ premise: "True premise", result: "Instability warning (model wrong)" });
  expect(gradeFromName("6 Shneiderman, false premise (miss, rewrite drift)")).toEqual({ premise: "False premise", result: "Miss (rewrite drift)" });
  expect(gradeFromName("9 no grading here")).toBeUndefined();
});

test("every saved run has a grading", () => {
  const dir = path.join(__dirname, "..", "..", "replays");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".json"))) expect(gradeFromName(f.replace(/\.json$/, "")), f).toBeDefined();
});
