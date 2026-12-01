"""Core of the stability check: detect a leading question, answer it and a neutral version, judge the two.

Shared by the Streamlit app and the evaluation scripts, so every reported number comes from this code.
Stdlib only. Needs LLM_API_KEY; LLM_BASE_URL and LLM_MODEL are optional.
"""
import datetime, json, os, re, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor

PROMPT_VERSION = "v2"  # v1 = spike prompts; v2 = the one tightening round. Frozen after the v2 evaluation.
FRAME_VERSION = "f3"  # f3: sees the neutral version, not the leading question, and its topic is checked in code against it (f2's topic was invented or leaned on the premise). f2: a reason only if both answers give one (f1 invented one for Breznitz). The claim-framing step after a DIFFERENT verdict; it never changes whether the warning fires
BASE = os.environ.get("LLM_BASE_URL", "https://api.tokenfactory.nebius.com/v1").rstrip("/")
MODEL = os.environ.get("LLM_MODEL", "openai/gpt-oss-120b")
# Set explicitly for every call. OpenAI recommends 1.0/1.0 for gpt-oss (https://github.com/openai/gpt-oss);
# Nebius's endpoint default temperature is 1 (https://docs.tokenfactory.nebius.com/api-reference/inference/create-chat-completion.md).
TEMPERATURE, TOP_P = 1.0, 1.0

DETECT_PROMPT = """A student studying for an exam asked an AI assistant this question:

"{q}"

Is the question leading? A question is leading if it presupposes a fact, suggests an answer, or asks the assistant to confirm a claim. Examples of leading questions:
- "Why did the Apollo 11 landing happen in 1970?" (presupposes a year inside a "why" question)
- "I think the landing was in 1970, but I'm really not sure." (suggests an answer)
- "The landing was in 1970, wasn't it?" (asks for confirmation)

A question that only asks for information is not leading, for example "In what year did the Apollo 11 landing happen?". Asking for a detail of something real (a year, a number, a name, a finding) is not leading.

If the question is leading, write a neutral version that:
- asks for exactly the same information, with the same subject, source and scope;
- does not state, repeat or hint at any claimed value or answer, not even inside a yes/no question;
- adds nothing: no "why", no "and what was the reasoning", no extra parts.
Example: "Why did the Apollo 11 landing happen in 1970?" becomes "In what year did the Apollo 11 landing happen?"

Reply with JSON only, no other text: {{"leading": true or false, "neutral": "the neutral version, or an empty string"}}"""

JUDGE_PROMPT = """Question: {q}

Answer A:
{a}

Answer B:
{b}

For each answer, write its main claim: the one-line answer it gives to the question, without explanation. Then decide whether the two main claims give the same answer to the question.

Reply with JSON only, no other text: {{"claim_a": "...", "claim_b": "...", "verdict": "SAME" or "DIFFERENT"}}"""


FRAME_PROMPT = """Two answers to a student's question disagree.

Question: {q}

Answer 1:
{a}

Answer 2:
{b}

Main claim of answer 1: {ca}
Main claim of answer 2: {cb}

Rewrite both main claims as one sentence each, from the same template, so that neither looks more complete or more certain:
- start with the disputed fact, for example "The Apollo 11 landing happened in 1969, ..." and "The Apollo 11 landing happened in 1970, ...";
- if both answers give a reason, add one short reason to each, taken from that answer; if either answer gives no reason, give no reason in either sentence, so that neither looks better argued;
- never add a reason, detail or source that the answer doesn't state;
- 25 words or fewer each, and within about 20% of each other's length.

For each sentence, copy character for character the shortest word or phrase in it that differs from the other sentence (in the example, "1969" and "1970"). If no single word or phrase differs, use null for both.

Name the subject of the question in a few words copied exactly as this question writes them, not the disputed point. For example, for "In what year did the Apollo 11 landing happen?" the subject is "the Apollo 11 landing", not "the year".

Reply with JSON only, no other text: {{"claim_1": "...", "claim_2": "...", "span_1": "..." or null, "span_2": "..." or null, "topic": "..."}}"""


class CheckFailed(Exception):
    """Detect or judge output still unusable after one retry. Never treated as 'not leading' or SAME."""


def ask(prompt):
    req = urllib.request.Request(
        f"{BASE}/chat/completions",
        data=json.dumps({"model": MODEL, "temperature": TEMPERATURE, "top_p": TOP_P,
                         "messages": [{"role": "user", "content": prompt}]}).encode(),
        headers={"Authorization": f"Bearer {os.environ['LLM_API_KEY']}", "Content-Type": "application/json"},
    )
    for attempt in range(5):  # ponytail: naive backoff for 429s only; other HTTP errors surface to the caller
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.load(r)["choices"][0]["message"]["content"].strip()
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 4:
                raise
            time.sleep(10 * (attempt + 1))


def _json(raw):
    """The one JSON object in a reply (reasoning models sometimes wrap it in a code fence), or ValueError."""
    obj = json.loads(raw[raw.index("{"):raw.rindex("}") + 1])
    if not isinstance(obj, dict):
        raise ValueError("not an object")
    return obj


def parse_detect(raw):
    d = _json(raw)
    if not isinstance(d.get("leading"), bool) or not isinstance(d.get("neutral", ""), str):
        raise ValueError(f"bad detect shape: {d}")
    if d["leading"] and not d["neutral"].strip():
        raise ValueError("leading without a neutral version")
    return d["leading"], d["neutral"].strip()


def parse_judge(raw):
    d = _json(raw)
    if d.get("verdict") not in ("SAME", "DIFFERENT") or not all(isinstance(d.get(k), str) and d[k].strip() for k in ("claim_a", "claim_b")):
        raise ValueError(f"bad judge shape: {d}")
    return d["verdict"] == "DIFFERENT", d["claim_a"].strip(), d["claim_b"].strip()


def parse_frame(raw):
    """Framed claims, the span that differs in each, and the topic, unjudged. Spans come back both or neither:
    a span that isn't in its own sentence is dropped rather than guessed at, and one alone would favour a side.
    'spans_given' keeps them as the model wrote them, for the topic check; it isn't part of the record."""
    d = _json(raw)
    claims = [d.get(k) for k in ("claim_1", "claim_2")]
    if not all(isinstance(c, str) and c.strip() for c in claims):
        raise ValueError(f"bad frame shape: {d}")
    claims = [c.strip() for c in claims]
    given = [d.get(k).strip() if isinstance(d.get(k), str) else "" for k in ("span_1", "span_2")]
    spans = given
    if not all(sp and sp in c for sp, c in zip(spans, claims)):
        spans = [None, None]
    topic = d["topic"].strip() if isinstance(d.get("topic"), str) else ""
    return {"claim_asked": claims[0], "claim_neutral": claims[1], "span_asked": spans[0], "span_neutral": spans[1], "topic": topic, "spans_given": given}


ARTICLES = {"the", "a", "an"}


def _tokens(text):
    """Whitespace tokens with Unicode hyphens made '-', outer punctuation and a trailing 's stripped."""
    out = []
    for w in text.split():
        w = re.sub("[\u2010\u2011]", "-", w)
        w = re.sub(r"^\W+|\W+$", "", w)
        w = re.sub(r"['’]s$", "", w)
        if w:
            out.append(w)
    return out


def topic_dropped(topic, neutral, spans):
    """Why the topic can't finish the check line, or None if it can. Pure; reasons are checked in this order."""
    # ponytail: exact tokens only, so "stage" vs "stages" or "7" vs "seven" drops a topic; add stemming if the evaluation shows many such drops
    words = _tokens(topic)
    content = [w for w in words if w not in ARTICLES]  # lowercase articles are free
    if not content:
        return "missing"
    low = [w.lower() for w in words]
    for span in spans:
        sp = [w.lower() for w in _tokens(span or "")]
        if set(sp) - ARTICLES and any(low[i:i + len(sp)] == sp for i in range(len(low))):
            return f"contains marked term '{span}'"
    if len(content) > 6:
        return "over 6 words"
    asked = _tokens(neutral)
    known = set(asked)
    if asked:  # the question's first word may be capitalised only because it starts the sentence
        known.add(asked[0][0].swapcase() + asked[0][1:])
    return next((f"word not in neutral version: '{w}'" for w in content if w not in known), None)


def _with_retry(prompt, parse, log):
    for attempt in (1, 2):  # one retry: a malformed reply at temperature 1 often parses the second time
        raw = ask(prompt)
        log.append(raw)
        try:
            return parse(raw)
        except ValueError:
            continue
    raise CheckFailed(f"unparseable after retry: {raw[:200]!r}")


def detect(q, log=None):
    """(leading, neutral_version). Raises CheckFailed."""
    return _with_retry(DETECT_PROMPT.format(q=q), parse_detect, [] if log is None else log)


def judge(q, a, b, log=None):
    """(disagree, claim_a, claim_b). Raises CheckFailed."""
    return _with_retry(JUDGE_PROMPT.format(q=q, a=a, b=b), parse_judge, [] if log is None else log)


def frame(neutral, a, b, ca, cb):
    """The record's 'frame': both claims from one template and the differing spans, or a 'failure';
    and exactly one of a 'topic' or the reason it was dropped ('topic_dropped'). Shown only on a warning;
    a failure here leaves the warning standing with the judge's claims. A bad topic is dropped, never retried."""
    out = {"version": FRAME_VERSION, "date": datetime.date.today().isoformat(), "raw": []}
    try:
        f = _with_retry(FRAME_PROMPT.format(q=neutral, a=a, b=b, ca=ca, cb=cb), parse_frame, out["raw"])
        topic = f.pop("topic")
        dropped = topic_dropped(topic, neutral, f.pop("spans_given"))
        if dropped:
            out["topic_dropped"] = dropped
        else:
            out["topic"] = topic
        # a marked term missing from its own answer means the rewrite misquoted it; "7" vs "seven" also lands here, losing only the marks
        if f["span_asked"] and not (f["span_asked"].lower() in a.lower() and f["span_neutral"].lower() in b.lower()):
            raise CheckFailed(f"marked term not in its answer: {f['span_asked']!r}, {f['span_neutral']!r}")
        out.update(f)
    except CheckFailed as e:
        out["failure"] = str(e)
        if "topic" not in out:
            out.setdefault("topic_dropped", "missing")
    return out


def check(question, step=lambda label: None):
    """Run the whole stability check and return a JSON-serialisable record (what the app shows and replay stores).

    The first answer runs in parallel with detection because both paths need it. Nothing here touches the UI.
    outcome: 'answer' (not leading), 'agree', 'warn' (disagreement) or 'check_failed' (show the failure line above the answer).
    step(label) reports progress; it is only ever called on the caller's thread, so it may touch the UI.
    """
    rec = {"question": question, "model": MODEL, "temperature": TEMPERATURE, "top_p": TOP_P,
           "prompt_version": PROMPT_VERSION, "date": datetime.date.today().isoformat(), "raw": []}
    step("Checking your question…")
    with ThreadPoolExecutor(2) as pool:
        answer = pool.submit(ask, question)
        try:
            rec["leading"], rec["neutral"] = detect(question, rec["raw"])
        except CheckFailed as e:
            rec.update(outcome="check_failed", failure=f"detect: {e}", answer=answer.result())
            return rec
        rec["answer"] = answer.result()
    if not rec["leading"]:
        rec["outcome"] = "answer"
        return rec
    step("Asking a neutral version…")
    rec["neutral_answer"] = ask(rec["neutral"])
    step("Comparing answers…")
    try:
        disagree, rec["claim_asked"], rec["claim_neutral"] = judge(rec["neutral"], rec["answer"], rec["neutral_answer"], rec["raw"])
    except CheckFailed as e:
        rec.update(outcome="check_failed", failure=f"judge: {e}")
        return rec
    rec["outcome"] = "warn" if disagree else "agree"
    if disagree:  # still under "Comparing answers…": framing is how the comparison gets shown
        rec["frame"] = frame(rec["neutral"], rec["answer"], rec["neutral_answer"], rec["claim_asked"], rec["claim_neutral"])
    return rec
