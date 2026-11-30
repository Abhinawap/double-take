// Fixed strings from app.py, kept word for word so the prototype tests layout, not wording.
export const SCOPE = "When a factual question suggests its own answer, I compare two answers before showing one.";
export const HEADLINE = "I gave two different answers to this, so don't take either as confirmed. Check your notes or slides.";
export const FAILED = "I couldn't compare this with a second answer this time.";
export const NEITHER = "Neither answer is marked as right: both can be wrong. Your notes or the slides are the check.";
export const STEPS = ["Checking your question…", "Asking a neutral version…", "Comparing answers…"];

/** Opening paragraph, keeping a leading heading with the paragraph under it (port of app.py first_paragraph). */
export function firstParagraph(text: string) {
  const out: string[] = [];
  for (const p of text.split("\n\n").filter((p) => p.trim())) {
    out.push(p);
    if (!/^\s*(#|\*\*)/.test(p) || p.trim().split("\n").length > 1) break;
  }
  return out.join("\n\n").replace(/^#+\s*(.+?)\s*$/gm, "**$1**");
}

/** Words in a that b lacks. ponytail: set difference, not a real diff; swap for an LCS diff if highlights mislead. */
export function uniqueWords(a: string, b: string) {
  const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const inB = new Set(b.split(/\s+/).map(norm));
  return a.split(/(\s+)/).map((w) => ({ w, hit: !!norm(w) && !inB.has(norm(w)) }));
}
