# Landing copy: Double Take
<!-- pattern: product-demo-features (Hero > Product mockup > Feature breakdown > Comparison > CTA) -->

## Hero  <!-- beat: Hook -->
# Your wording shouldn't change the answer. Sometimes it does.
Ask a course question. If it suggests its own answer, Double Take asks a neutral version too and shows you when the two answers disagree.
[Try a saved run](/check?run=1) · [Live demo (needs a key)](/check?mode=live)
<!-- evidence: storyboard §2, §3 (stability.py:114-144, app.py:10) -->

## Product mockup  <!-- beat: Hook → Insight -->
Live render of replay 1 (Norman), the warning state, not a screenshot.
Caption: "Why does Norman's model have five stages?" got "five" as asked and "seven" asked neutrally. The model has seven.
<!-- evidence: replays/1 Norman, truth field "Seven." -->

## How it works  <!-- beat: Insight; storyboard §6 -->
### It spots a leading question
If your question presupposes or suggests an answer, the model writes a neutral version.
### It answers both
Your answer waits until the comparison is done, so a wrong one can't anchor you first.
### It compares the main claims
A judge pulls out each answer's main claim and calls them the same or different.
### It shows both, or gets out of the way
Different: both answers side by side, neither marked right. Same: your answer, no badge.
<!-- evidence: stability.py:103-144, ADR 0003, project-brief.md:36 -->

## Comparison  <!-- beat: Conflict → Resolution -->
### A plain assistant vs Double Take, same question
Plain: one fluent answer explaining why there are five stages.
Double Take: "I gave two different answers to this, so don't take either as confirmed." Then both, side by side.
### What the evaluation found
- Warned on 9 of 12 false-premise questions, with no false alarms. Missed 3: two rewrites dropped the premise, and once both answers were wrong the same way.
- Stayed silent on 7 of 12 true-premise questions, and warned 5 students whose premise was right.
- 12 items each, one model (gpt-oss-120b), prompts frozen before any result.
<!-- evidence: storyboard §4, §8 (README.md:25-27) -->

## CTA  <!-- beat: Resolution -->
## See it on eight saved runs
Warnings, silent agreements and misses, recorded from the shipped code. No key needed.
[Try a saved run](/check?run=1)
Secondary: [Live demo (needs a key)](/check?mode=live) · [Source on GitHub](https://github.com/Abhinawap/double-take)
<!-- evidence: replays/ (8 files), README.md:21 -->
