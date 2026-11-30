# Landing Storyboard: Double Take

## 1. Purpose & reader
- Question the page answers: what does this do when I ask a course question, and can I see it work without a key? [Filled: follows from the confirmed reader and CTA; Replay is the key-free path, app.py:47-49]
- Reader: students and markers first, recruiters second. [Filled: user, 2026-11-30]
- Stakes / why now: an AI answer can flip with how you word the question, and a leading question gets the answer it suggests. [Filled: replays/1 Norman: "five" when led, "seven" neutrally; README.md:25]

## 2. Key message
Double Take asks your question a second, neutral way and warns you when the two answers disagree. [Filled: stability.py:114-144, README.md:3]

## 3. Above the fold
- Headline (10 words max): "Wording a question shouldn't change the answer. Sometimes it does." [Filled: derived from §2 and replay 1]
- Subhead: For students checking course facts: when a question suggests its own answer, Double Take compares two answers before showing one. [Filled: app.py:10 scope line]
- Primary CTA label: "Try a saved run" [Filled: user, 2026-11-30; Replay needs no key, README.md:21]
- Hero visual: docs/report/screenshots/sb1-norman-warning.png, or the live replay component rendering replay 1. [Filled: file exists]

## 4. Evidence
- Sources: v2 end-to-end run, 12 false-premise and 12 true-premise items (README.md:25-26); blind labelling of 30 verdicts (README.md:27); test_stability.py passes ("ok", run 2026-11-30); 8 saved replays in replays/. [Filled]
- Caveats: missed 3 of 12 false premises (2 rewrite drift, 1 both answers wrong); warned 5 of 12 students whose premise was right; 12 items, one model, one session. Agreement isn't correctness (project-brief.md:177). [Filled: README.md:25-26]

### Insight hierarchy
- Primary insight: a disagreement between two wordings is a cheap, visible signal that the answer isn't settled, shown before you accept it. [Filled: ADR 0003]
- Supporting evidence: Norman replay (5 vs 7 stages); 9 of 12 false premises warned, 0 false alarms on those. [Filled: README.md:25]
- Interesting (non-essential): judge agreement 24-26 of 30; claim lines 59 of 60 faithful. [Filled: README.md:27]

## 5. Narrative arc
### Hook (the problem)
You ask "Why does Norman's model have five stages?" and the assistant explains why five. The model has seven. [Filled: replays/1]
### Conflict (why it's hard / why existing options fall short)
Fluent explanations raise reliance on right and wrong answers alike, and a disclaimer doesn't fix expectations set by fluency. [Filled: A1 report (Si et al. 2024; Kim et al. 2025); project-brief.md:137]
### Insight (the key decision or technique)
Ask a neutral version too, compare the main claims, and if they differ, replace the answer with both side by side so neither anchors you. [Filled: ADR 0003, stability.py:114-144]
### Resolution (the result)
On 12 false-premise course questions the check warned on 9, with no false alarms; it never marks either answer as right. [Filled: README.md:25, app.py:41]

## 6. How it works
1. The model decides whether your question is leading and, if so, writes a neutral version. [Filled: stability.py:103-105]
2. It answers both versions; your answer is held until the comparison finishes. [Filled: ADR 0003, stability.py:125-136]
3. A judge extracts each main claim and returns SAME or DIFFERENT. [Filled: stability.py:108-110]
4. DIFFERENT: an instability warning replaces the answer. SAME or not leading: the normal answer, no badge. [Filled: app.py:27-45, project-brief.md:36]

## 7. Proof
- No users, stars (0, gh repo view), quotes or press. BLANK: section cut.

## 8. Objections
- "Does it flag everything?" No: on true premises it stayed silent on 7 of 12. [Filled: README.md:26]
- "Is the second answer the right one?" Neither is marked right; both can be wrong (Kim item). [Filled: app.py:41, README.md:25]
- "What does it miss?" 3 of 12 false premises; open-ended questions aren't flagged. [Filled: README.md:25, replays/5]

## 9. Primary CTA
- Action: open a saved run in the app. [Filled: user, 2026-11-30]
- Target: /check?run=1 [Filled: web/app/page.tsx]
- Secondary links: "Live demo (needs a key)" → /check?mode=live, for the author's own demos [Filled: user, 2026-11-30]; GitHub repo.

## 10. Design inputs
- Product type: AI study tool / research prototype [Filled: README.md:3]
- Audience: students and markers first, recruiters second [Filled: user]
- Tone words (3): calm, honest, precise [Filled: user]
- Visual reference: Dieter Rams / Braun graphics via Systems Studio's Das Programm (dasprogramm.co.uk; the-brandidentity.com write-up): off-white, near-black, one grey, hairline rows, square corners, sparing orange; no purple or magenta [Filled: user, 2026-11-30]
- Layout: chat thread (prototype variant B) [Filled: user, 2026-11-30]
