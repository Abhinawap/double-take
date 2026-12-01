// Fails if the fixed wording in lib/copy.ts drifts from app.py, the Streamlit app the evaluation shipped.
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const py = read("../../app.py"), ts = read("../lib/copy.ts");
let failed = false;
for (const name of ["SCOPE", "HEADLINE", "FAILED"]) {
  const a = py.match(new RegExp(`^${name} = "(.*)"$`, "m"))?.[1];
  const b = ts.match(new RegExp(`^export const ${name} = "(.*)";$`, "m"))?.[1];
  if (!a || a !== b) { failed = true; console.error(`${name} differs:\n  app.py:  ${a}\n  copy.ts: ${b}`); }
}
if (failed) process.exit(1);
console.log("copy.ts matches app.py");
