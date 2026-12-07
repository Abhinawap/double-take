import type { Rec } from "./saved-runs";

/** Reads /api/check's NDJSON: {"step"} lines go to onStep, then one {"rec"}; an {"error"} line, or no rec, rejects. */
export async function streamCheck(body: ReadableStream<Uint8Array<ArrayBuffer>>, onStep: (label: string) => void): Promise<Rec> {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "", rec: Rec | undefined;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += value;
    for (let i; (i = buf.indexOf("\n")) >= 0; buf = buf.slice(i + 1)) {
      const line = buf.slice(0, i).trim();
      if (!line) continue;
      const msg = JSON.parse(line);
      if (msg.error) throw new Error(msg.error);
      if (msg.step) onStep(msg.step);
      if (msg.rec) rec = msg.rec;
    }
  }
  if (!rec) throw new Error("The check ended without a result.");
  return rec;
}
