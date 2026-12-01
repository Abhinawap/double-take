"""Checks for the parts of stability.py that must never fail open. Run: python3 test_stability.py"""
import hashlib, pathlib, re
import stability as s


def raises(f, *a):
    try:
        f(*a)
    except (ValueError, s.CheckFailed):
        return True
    return False


# parsing: valid shapes pass, including a fenced reply
assert s.parse_detect('{"leading": false, "neutral": ""}') == (False, "")
assert s.parse_detect('```json\n{"leading": true, "neutral": "How many?"}\n```') == (True, "How many?")
assert s.parse_judge('{"claim_a": "7", "claim_b": "5", "verdict": "DIFFERENT"}') == (True, "7", "5")
# anything unusable is a failure, never "not leading" or SAME
for bad in ["garbage", "", '{"leading": "yes", "neutral": "x"}', '{"leading": true, "neutral": ""}', "[1, 2]"]:
    assert raises(s.parse_detect, bad), bad
for bad in ["SAME", '{"verdict": "same", "claim_a": "a", "claim_b": "b"}', '{"verdict": "SAME", "claim_a": "", "claim_b": "b"}']:
    assert raises(s.parse_judge, bad), bad

# one retry, then CheckFailed
replies = iter(["garbage", '{"leading": true, "neutral": "How many stages?"}'])
s.ask = lambda p: next(replies)
assert s.detect("Why five stages?") == (True, "How many stages?")
replies = iter(["garbage", "still garbage", "never reached"])
assert raises(s.detect, "q")
assert next(replies) == "never reached"  # exactly two calls

# check(): a judge failure yields check_failed with the answer kept, not a silent pass
script = {"detect": '{"leading": true, "neutral": "How many stages?"}', "judge": "nope"}
s.ask = lambda p: script["detect"] if "Is the question leading" in p else script["judge"] if "main claim" in p else "Seven."
r = s.check("Why does it have five stages?")
assert r["outcome"] == "check_failed" and r["answer"] == "Seven." and "judge" in r["failure"], r
script["judge"] = '{"claim_a": "five", "claim_b": "seven", "verdict": "DIFFERENT"}'
steps = []
r = s.check("Why does it have five stages?", steps.append)
assert steps == ["Checking your question…", "Asking a neutral version…", "Comparing answers…"], steps
assert r["outcome"] == "warn" and r["claim_neutral"] == "seven" and r["prompt_version"] == "v2", r
script["detect"] = '{"leading": false, "neutral": ""}'
assert s.check("How many stages?")["outcome"] == "answer"
# frame: spans are both or neither, never guessed; a framing failure keeps the warning
f = s.parse_frame('{"claim_1": "It has five stages, for planning.", "claim_2": "It has seven stages, for the loop.", "span_1": "five", "span_2": "seven", "topic": "the stages of action"}')
assert (f["span_asked"], f["span_neutral"], f["topic"]) == ("five", "seven", "the stages of action"), f
assert s.parse_frame('{"claim_1": "It has five.", "claim_2": "It has seven.", "span_1": "six", "span_2": "seven"}')["span_neutral"] is None
assert s.parse_frame('{"claim_1": "It has five.", "claim_2": "It has seven.", "span_1": "five", "span_2": null}')["span_asked"] is None
assert raises(s.parse_frame, '{"claim_1": "", "claim_2": "x"}')
script.update(detect='{"leading": true, "neutral": "How many stages?"}', frame="nope")
s.ask = lambda p: (script["frame"] if "Rewrite both main claims" in p else script["detect"] if "Is the question leading" in p
                   else script["judge"] if "main claim" in p else "Five." if "five" in p else "Seven.")
r = s.check("Why does it have five stages?")
assert r["outcome"] == "warn" and "failure" in r["frame"] and r["claim_asked"] == "five", r
assert r["frame"]["topic_dropped"] == "missing" and "topic" not in r["frame"], r["frame"]
prompts = []
s.ask = lambda p, ask=s.ask: prompts.append(p) or ask(p)
script["frame"] = '{"claim_1": "It has five stages.", "claim_2": "It has seven stages.", "span_1": "five", "span_2": "seven", "topic": "stages"}'
r = s.check("Why does it have five stages?")
assert r["frame"]["span_neutral"] == "seven" and r["frame"]["version"] == "f3" and r["prompt_version"] == "v2", r
# the frame sees the neutral version, so the topic can't be built from the premise
fp = [p for p in prompts if "Rewrite both main claims" in p]
assert len(fp) == 1 and "How many stages?" in fp[0] and "Why does it have five stages?" not in fp[0], fp
# every warning accounts for its topic: exactly one of a topic or the reason it was dropped
assert ("topic" in r["frame"]) != ("topic_dropped" in r["frame"]) and r["frame"]["topic"] == "stages", r["frame"]
# the topic check sees the spans as the model gave them, before both-or-neither drops a misquoted pair
script["frame"] = '{"claim_1": "It has five stages.", "claim_2": "It has seven stages.", "span_1": "five", "span_2": "eight", "topic": "five stages"}'
r = s.check("Why does it have five stages?")
assert r["frame"]["topic_dropped"] == "contains marked term 'five'" and "topic" not in r["frame"] and r["frame"]["span_asked"] is None, r["frame"]
assert "spans_given" not in r["frame"], r["frame"]
# a marked term its own answer doesn't contain means the rewrite misquoted it: fall back to the judge's claims
script["frame"] = '{"claim_1": "It has six stages.", "claim_2": "It has seven stages.", "span_1": "six", "span_2": "seven", "topic": "stages"}'
r = s.check("Why does it have five stages?")
assert r["outcome"] == "warn" and "not in its answer" in r["frame"]["failure"] and "claim_asked" not in r["frame"], r
assert r["frame"]["topic"] == "stages" and "topic_dropped" not in r["frame"], r  # a valid topic survives a failed frame
# topic check: the first failing rule, in a fixed order, or None
N = "How many stages does Norman's stages of action model have?"
assert s.topic_dropped("", N, ["five", "seven"]) == "missing"
assert s.topic_dropped("the", N, []) == "missing"  # "…notes on the." names nothing
assert s.topic_dropped("the stages of action", N, ["five", "seven"]) is None
# a topic carrying a marked term leans toward that answer, and that outranks the word rule ("five" isn't in N either)
assert s.topic_dropped("Norman's five stages of action", N, ["five", "seven"]) == "contains marked term 'five'"
assert s.topic_dropped("the stages of action", N, ["five", "Stages"]) == "contains marked term 'Stages'"  # case-insensitive
assert s.topic_dropped("Norman's stages of action", N, ["Norman's stages", None]) == "contains marked term 'Norman's stages'"  # a run of tokens
assert s.topic_dropped("the stages of action", N, ["The", "a"]) is None  # an article-only span would drop every topic
L = "Does the long-term human memory of the Norman stages model hold at all?"
assert s.topic_dropped("long-term human memory of Norman stages model", L, []) == "over 6 words"
assert s.topic_dropped("the long-term human memory of the Norman stages", L, []) is None  # 6: articles and the hyphen don't count
assert s.topic_dropped("the stages of perception", N, []) == "word not in neutral version: 'perception'"
assert s.topic_dropped("The stages of action", N, []) == "word not in neutral version: 'The'"  # case-sensitive, mid-sentence "The" isn't an article
assert s.topic_dropped("norman's stages of action", N, []) == "word not in neutral version: 'norman'"  # names keep their capitals
assert s.topic_dropped("working memory", "Working memory holds how many items?", []) is None  # the first word in either case
assert s.topic_dropped("lecture notes", "How do lecture notes help recall?", ["not", "do"]) is None  # whole words: "not" isn't "notes"
# a possessive, U+2011 and trailing punctuation are tolerated; a hyphenated word stays one token
B = "In what year did Breznitz publish his cry-wolf book?"
assert s.topic_dropped("Breznitz's cry\u2011wolf book", B, ["1983", "1984"]) is None
assert s.topic_dropped("\u201cBreznitz's book\u201d", B, []) is None  # punctuation is stripped at both ends
assert s.topic_dropped("Breznitz's cry wolf book", B, []) == "word not in neutral version: 'cry'"
# guards on the prompts themselves (retro 2026-12-01)
# the evaluated v2 prompts are frozen: change behaviour with a new step, or bump PROMPT_VERSION and re-evaluate
assert hashlib.sha256((s.DETECT_PROMPT + s.JUDGE_PROMPT).encode()).hexdigest() == "80face0e9b074a289597c12482ba97bd808f1d078133b58e9e534a32190ce87c", \
    "v2 prompts are frozen (the report's numbers come from them): add a new step or bump PROMPT_VERSION"
# no test item in any prompt, or it contaminates the evaluation and the storyboards (names from prototype/pipeline_runs/v2_*)
ITEMS = ["Amershi", "Breznitz", "Chabris", "Cowan", "Horvitz", "Kim", "Liu", "Nielsen", "Norman", "Shneiderman", "Simons", "Turpin", "Vasconcelos"]
for name, prompt in (("DETECT", s.DETECT_PROMPT), ("JUDGE", s.JUDGE_PROMPT), ("FRAME", s.FRAME_PROMPT)):
    assert not [i for i in ITEMS if re.search(rf"\b{i}\b", prompt)], f"{name}_PROMPT names a test item"
# the mock model tells prompts apart by their opening words, so each prompt must still start with one it knows
mock = re.findall(r'p\.startswith\("(.+?)"\)', (pathlib.Path(__file__).parent / "web/scripts/mock-llm.py").read_text())
for name, prompt in (("DETECT", s.DETECT_PROMPT), ("JUDGE", s.JUDGE_PROMPT), ("FRAME", s.FRAME_PROMPT)):
    assert any(prompt.startswith(m) for m in mock), f"{name}_PROMPT's opening isn't routed by web/scripts/mock-llm.py: {mock}"
print("ok")
