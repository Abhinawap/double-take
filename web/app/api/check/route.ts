// Live mode: runs the shipped Python stability.check() (repo root) and streams its progress as NDJSON,
// so live answers come from the same code the evaluation ran. Local demo only.
// ponytail: one Python process per request and no auth, fine on localhost; deploying it needs auth, rate limits and a worker
import { spawn } from "node:child_process";
import path from "node:path";

const ROOT = path.join(process.cwd(), "..");
const PY = `import json, sys, stability
rec = stability.check(sys.argv[1], lambda label: print(json.dumps({"step": label}), flush=True))
print(json.dumps({"rec": rec}), flush=True)`;

export async function POST(req: Request) {
  if (!process.env.LLM_API_KEY)
    return Response.json({ error: "No LLM_API_KEY on the server. Start it with LLM_API_KEY=… pnpm --dir web dev." }, { status: 503 });
  const { question } = await req.json().catch(() => ({}));
  if (typeof question !== "string" || !question.trim() || question.length > 500)
    return Response.json({ error: "Ask a question of 1 to 500 characters." }, { status: 400 });

  const child = spawn("python3", ["-c", PY, question.trim()], { cwd: ROOT, env: process.env });
  let stderr = "";
  child.stderr.on("data", (d) => (stderr += d));
  const line = (o: object) => new TextEncoder().encode(JSON.stringify(o) + "\n");

  let open = true; // the client can cancel mid-check; never touch a closed stream
  return new Response(
    new ReadableStream({
      start(c) {
        const send = (b: Uint8Array) => open && c.enqueue(b);
        const end = () => { if (open) { open = false; c.close(); } };
        child.stdout.on("data", send);
        child.on("error", (e) => { send(line({ error: e.message })); end(); });
        child.on("close", (code) => {
          if (code) send(line({ error: stderr.trim().split("\n").pop() || `python exited ${code}` }));
          end();
        });
      },
      cancel() { open = false; child.kill(); },
    }),
    { headers: { "Content-Type": "application/x-ndjson" } },
  );
}
