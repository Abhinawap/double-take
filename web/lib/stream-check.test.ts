import { expect, test } from "vitest";
import { streamCheck } from "./stream-check";

/** A response body that arrives in exactly these chunks. */
const body = (...chunks: string[]) =>
  new ReadableStream<Uint8Array<ArrayBuffer>>({
    start(c) {
      for (const s of chunks) c.enqueue(new TextEncoder().encode(s));
      c.close();
    },
  });

test("reports steps and returns the record, even when lines split across chunks", async () => {
  const steps: string[] = [];
  const rec = await streamCheck(body('{"step": "Checking', ' your question…"}\n\n{"step": "Comparing answers…"}\n{"rec": {"outcome"', ': "warn"}}\n'), (s) => steps.push(s));
  expect(steps).toEqual(["Checking your question…", "Comparing answers…"]);
  expect(rec).toEqual({ outcome: "warn" });
});

test("an error line or a missing record rejects", async () => {
  await expect(streamCheck(body('{"step": "Checking your question…"}\n{"error": "HTTP 500"}\n'), () => {})).rejects.toThrow("HTTP 500");
  await expect(streamCheck(body('{"step": "Checking your question…"}\n'), () => {})).rejects.toThrow("without a result");
});
