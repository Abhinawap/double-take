// Fails if any string in lib/copy.ts no longer appears, quoted and word for word, in app.py or stability.py,
// the Streamlit app and check the evaluation shipped.
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const py = read("../../app.py") + read("../../stability.py");
const missing = [...read("../lib/copy.ts").matchAll(/"([^"]+)"/g)].map((m) => m[1]).filter((s) => !py.includes(`"${s}"`));
if (missing.length) { console.error(`copy.ts strings not found in app.py or stability.py:\n  ${missing.join("\n  ")}`); process.exit(1); }
console.log("copy.ts matches app.py and stability.py");
