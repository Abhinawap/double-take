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
f = s.parse_frame('{"claim_1": "It has five stages, for planning.", "claim_2": "It has seven stages, for the loop.", "span_1": "five", "span_2": "seven"}')
assert (f["span_asked"], f["span_neutral"]) == ("five", "seven") and "topic" not in f, f
assert s.parse_frame('{"claim_1": "It has five.", "claim_2": "It has seven.", "span_1": "six", "span_2": "seven"}')["span_neutral"] is None
assert s.parse_frame('{"claim_1": "It has five.", "claim_2": "It has seven.", "span_1": "five", "span_2": null}')["span_asked"] is None
assert raises(s.parse_frame, '{"claim_1": "", "claim_2": "x"}')
script.update(detect='{"leading": true, "neutral": "How many stages?"}', frame="nope")
s.ask = lambda p: (script["frame"] if "Rewrite both main claims" in p else script["detect"] if "Is the question leading" in p
                   else script["judge"] if "main claim" in p else "Five." if "five" in p else "Seven.")
r = s.check("Why does it have five stages?")
assert r["outcome"] == "warn" and "failure" in r["frame"] and r["claim_asked"] == "five", r
prompts = []
s.ask = lambda p, ask=s.ask: prompts.append(p) or ask(p)
script["frame"] = '{"claim_1": "It has five stages.", "claim_2": "It has seven stages.", "span_1": "five", "span_2": "seven"}'
r = s.check("Why does it have five stages?")
assert r["frame"]["span_neutral"] == "seven" and r["frame"]["version"] == "f4" and r["prompt_version"] == "v2", r
# the frame sees the neutral version, not the leading question with its premise
fp = [p for p in prompts if "Rewrite both main claims" in p]
assert len(fp) == 1 and "How many stages?" in fp[0] and "Why does it have five stages?" not in fp[0], fp
# f4 asks for no topic, so the frame records none, and no reason for its absence either
assert "topic" not in r["frame"] and "topic_dropped" not in r["frame"], r["frame"]
# a marked term its own answer doesn't contain means the rewrite misquoted it: fall back to the judge's claims
script["frame"] = '{"claim_1": "It has six stages.", "claim_2": "It has seven stages.", "span_1": "six", "span_2": "seven"}'
r = s.check("Why does it have five stages?")
assert r["outcome"] == "warn" and "not in its answer" in r["frame"]["failure"] and "claim_asked" not in r["frame"], r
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
