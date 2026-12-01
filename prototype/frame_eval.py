"""Evaluation of the frame step (stability.frame) on the saved warnings in ../replays.

Calls the frame step directly on each warning replay's stored neutral version, answers and judge claims, N times
(default 3), so runs differ only in the step being judged. Prints what the reading checklist needs, then a count of
dropped-topic reasons. Saves every frame record, keyed by replay and run number, to
.scratch/web-prototype/frame_eval_runs.json (which ticket 04 copies from). Writes nothing to replays/.

Run from A2/:  python3 prototype/frame_eval.py [N]
Variables in web/.env.local (the key) fill in any not already set; the key is never printed or written.
One evaluation of the two warnings at N=3 is 6 calls, up to 12 with retries.
"""
import collections, json, os, pathlib, re, sys
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parent.parent
ENV = ROOT / "web/.env.local"
for line in (ENV.read_text().splitlines() if ENV.exists() else []):  # before importing stability, which reads LLM_BASE_URL at import
    k, sep, v = line.partition("=")
    if sep and not k.strip().startswith("#"):
        os.environ.setdefault(k.strip(), v.strip().strip("\"'"))
sys.path.insert(0, str(ROOT))
import stability as s

OUT = ROOT / ".scratch/web-prototype/frame_eval_runs.json"
# Phrases that point at the answers rather than state a claim; the claims replace the answers, so the student never sees "answer 1".
FILLER = ["according to the first answer", "according to the second answer", "according to answer", "according to the answer",
          "the first answer", "the second answer", "answer 1", "answer 2", "this answer", "the answer states", "it is claimed"]


def shown(fr):
    """The claims and spans to read: the record's, or for a failed frame the last reply's, if it parses."""
    if "failure" not in fr:
        return fr
    try:
        return s.parse_frame(fr["raw"][-1]) if fr["raw"] else None
    except ValueError:
        return None


def report(fr, rec):
    lines = [f"  topic: {fr['topic']!r}" if "topic" in fr else f"  topic_dropped: {fr['topic_dropped']}"]
    if "failure" in fr:
        lines.append(f"  FAILURE: {fr['failure']}")
    c = shown(fr)
    if c is None:
        return lines
    n = [len(c[k].split()) for k in ("claim_asked", "claim_neutral")]
    lines += [f"  claim 1 ({n[0]} words): {c['claim_asked']}",
              f"  claim 2 ({n[1]} words): {c['claim_neutral']}",
              f"  length ratio: {max(n) / min(n):.2f}"]
    for label, k, ans in (("span 1", "span_asked", rec["answer"]), ("span 2", "span_neutral", rec["neutral_answer"])):
        sp = c[k]
        lines.append(f"  {label}: {sp!r}" + ("" if sp is None else f", in its answer: {sp.lower() in ans.lower()}"))
    found = [p for p in FILLER if p in (c["claim_asked"] + " " + c["claim_neutral"]).lower()]
    found = [p for p in found if not any(p != q and p in q for q in found)]  # "the first answer" inside "according to the first answer" is one hit
    lines.append(f"  filler: {', '.join(found) or 'none'}")
    return lines


def main():
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 3
    if OUT.exists():  # the saved runs are what the author reads and ticket 04 copies; never overwrite them silently
        sys.exit(f"{OUT} exists: move or delete it to run again")
    warns = {p.stem: json.loads(p.read_text()) for p in sorted((ROOT / "replays").glob("*.json"))}
    warns = {k: r for k, r in warns.items() if r["outcome"] == "warn"}
    jobs = [(k, i) for k in warns for i in range(1, n + 1)]

    def run(job):
        r = warns[job[0]]
        try:
            return s.frame(r["neutral"], r["answer"], r["neutral_answer"], r["claim_asked"], r["claim_neutral"])
        except Exception as e:  # an HTTP error or timeout loses this run only, not the other paid calls
            return {"version": s.FRAME_VERSION, "raw": [], "failure": f"call: {type(e).__name__}: {e}", "topic_dropped": "missing"}

    with ThreadPoolExecutor(len(jobs)) as pool:
        frames = list(pool.map(run, jobs))
    saved, reasons = collections.defaultdict(dict), collections.Counter()
    for (k, i), fr in zip(jobs, frames):
        saved[k][str(i)] = fr
        if "topic" in fr:
            reasons["(kept)"] += 1
        elif "failure" in fr and shown(fr) is None:  # no parsed reply, so "missing" says nothing about the topic
            reasons["(frame failed)"] += 1
        else:
            reasons[re.split("[:']", fr["topic_dropped"])[0].strip()] += 1
        print(f"\n## {k}, run {i}\n  neutral: {warns[k]['neutral']}\n" + "\n".join(report(fr, warns[k])))
    print(f"\nTopic over {len(jobs)} runs: " + ", ".join(f"{r} {c}" for r, c in reasons.most_common()))
    OUT.write_text(json.dumps(saved, indent=2, ensure_ascii=False))
    print(f"Saved {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
