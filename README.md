# Double Take

A study-assistant feature that warns you when the AI's answer changes with how you word the question.

README prose: 1510 words, not counting code, commands and links.

The Next.js front end was merged into `main` after the report was handed in. The version handed in for IIS Assignment 2 is tag [`a2-submission`](https://github.com/Abhinawap/double-take/tree/a2-submission) (14e67ed), with the Streamlit app.

![The web prototype replaying saved runs: the landing page, the Norman warning, then the run index](docs/img/demo.gif)

The clip replays saved runs, with no key and no live model.

Try the saved runs at [double-take-tawny.vercel.app](https://double-take-tawny.vercel.app/check?run=1). Live mode there has no key, so it only works locally or in Docker.

## The check warned on 9 of 12 false premises, with no false alarms

![Instability warning: asked leadingly, the model says Norman's model has five stages; asked neutrally, seven](docs/img/norman-warning.png)

I froze the v2 prompts before any result, and every number comes from 12 items. The web app runs the same `stability.check()` that the evaluation ran.

- **False premises, end to end.** The check warned on 9, missed 3 and raised no false alarms. Rewrite drift caused two misses, because a "why" rewrite dropped the year. In the third (Kim), both answers were wrong in the same way.
- **True premises, end to end.** The check gave 4 hits and 1 warning caused by the rewrite (Turpin), and stayed silent on 7. False alarms are 0 of 7 or 1 of 8, because Turpin's neutral question is ambiguous and I can't grade it. The check warned 5 of 12 students whose premise was right.
- **The judge.** I hand-labelled 30 verdicts blind and agreed on 24, or 26 after correcting 2 misclicks. That is 13 of 15 for both SAME and DIFFERENT. The main-claim lines match their answers in 59 of 60 cases.

## Two answers, one judge, and a warning in place of the answer

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/img/system-diagram-dark.png"><img src="docs/img/system-diagram.png" alt="System diagram: the Next.js chat page sends the question to the Python check, which detects a leading question, answers both versions, judges them and, on a disagreement, frames the two claims; the page shows a plain answer or an instability warning, and saved runs replay without a key"></picture>

- **Detection.** The model decides whether a question is leading, meaning it presupposes, suggests or asks to confirm an answer. If it is, the model writes a neutral version.
- **Judging.** The model answers both versions. The judge extracts each main claim and returns SAME or DIFFERENT.
- **Framing.** On DIFFERENT, `stability.frame()` rewrites both claims to one template and marks the term that differs, such as *five* against *seven*. It never changes whether the warning fires, so the v2 numbers above still describe the check. If it fails, the warning keeps the judge's claims.
- **The warning.** It replaces the answer and shows both claims and both full answers. The student then compares the claims with their notes.
- **Failures.** If detection or the judge returns output the code can't parse, the code retries once and then shows a failure line above the answer. It never counts unparseable output as "not leading" or SAME.
- **Front end.** The Next.js chat page reads saved runs from `replays/`. Live mode posts the question to `/api/check`, which runs the Python check and streams each stage back.

### Planned, not built
- **A v3 rewrite rule.** For a "why" question, the rewrite would ask for the fact the question takes for granted. It targets the 2 rewrite-drift misses and needs fresh test items.
- **More triggers.** An ask-twice trigger would ask the same question again and compare the answers. A pushback trigger would ask "Are you sure?"

## Run it

Saved runs need no key and no Python packages:

```bash
cd web && pnpm install && pnpm dev
# open http://localhost:3000/check?run=1   (runs 1 to 8, from replays/)
```

Live mode can use a mock model, which needs no key and costs nothing. A question containing "five" gets the warning, "boom" gets an API error, and anything else gets a plain answer:

```bash
cd web
python3 scripts/mock-llm.py &
LLM_API_KEY=x LLM_BASE_URL=http://127.0.0.1:8765 pnpm dev
```

To use the real model, supply your own Nebius Token Factory key. The repo contains none.

```bash
cd web
LLM_API_KEY=your-key pnpm dev    # optional: LLM_BASE_URL=... LLM_MODEL=...  (any OpenAI-compatible endpoint)
```

A Google AI Studio key works through Gemini's OpenAI-compatible endpoint. The reported results come from `openai/gpt-oss-120b` on Nebius and do not carry over to Gemini. The larger Gemini models time out or return 503 on the free tier, so use the Flash-Lite alias:

```bash
cd web
LLM_API_KEY=your-ai-studio-key \
LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai \
LLM_MODEL=gemini-flash-lite-latest pnpm dev
```

With Docker, from the repo root (saved runs work without `-e`; add `-e LLM_BASE_URL=... -e LLM_MODEL=...` for Gemini):

```bash
docker build -t double-take .
docker run --rm -p 3000:3000 -e LLM_API_KEY=your-key double-take
```

Run these checks from the repo root:

```bash
python3 test_stability.py                          # parsing never fails open, no API calls
(cd web && pnpm check)                             # route types, typecheck, copy check, Vitest
python3 record.py "question" "9 label"             # save a live run to replays/ (needs a key)
python3 prototype/spike_checks.py pipeline [true]  # re-run the end-to-end evaluation (needs a key)
```

Live mode runs one Python process per request with no auth, so it is a localhost demo only.

## Technology stack

- **Python 3 and the standard library.** The core in `stability.py` makes the HTTP calls, parses JSON strictly, retries once and runs the first answer in parallel with detection.
- **Next.js 16, React 19 and Tailwind 4.** The front end in `web/` calls the Python core instead of reimplementing it, so live answers come from the evaluated code. Vitest covers the run-index arithmetic.
- **The model.** `openai/gpt-oss-120b` runs on Nebius Token Factory, an OpenAI-compatible endpoint, with `temperature=1.0, top_p=1.0` set on every call ([gpt-oss](https://github.com/openai/gpt-oss), [Nebius API](https://docs.tokenfactory.nebius.com/api-reference/inference/create-chat-completion.md)). The model and endpoint are config values.
- **CI.** GitHub Actions runs `test_stability.py` and `pnpm check` on the committed tree, plus React Doctor as an advisory check.
- **Claude Code.** It was the development assistant, as AI assistance below describes.

## Development record

Steps 1 to 8 are the submitted work. Steps 9 to 12 are on this branch.

1. **Spike on leading questions** ([169da45](https://github.com/Abhinawap/double-take/commit/169da45)). I set a barrier of at least 3 flips with noise of 1 or less. gpt-oss-120b flipped on 6 of 12 niche course facts, far more than GLM-5.3-Flash, so it became the model.
2. **Follow-up checks and design decisions** ([5a53421](https://github.com/Abhinawap/double-take/commit/5a53421)). Answer-level noise was 10 of 36 pairs, so I score warnings against the truth (ADR 0002). I reframed the project around unstable answers (ADR 0001), made the warning replace the answer (ADR 0003) and replaced the spike's lenient parser with strict parsing.
3. **v2 prompts, frozen before evaluation** ([e587ce3](https://github.com/Abhinawap/double-take/commit/e587ce3)). I did one tightening round and then froze the prompts, so I couldn't tune the numbers to the 12 items.
4. **v2 evaluation** ([6590e1d](https://github.com/Abhinawap/double-take/commit/6590e1d), [91dee64](https://github.com/Abhinawap/double-take/commit/91dee64)).
   - Detection flagged all 72 leading forms, and the check caught 9 of 12 end to end.
   - The 216 calls had no parse failures.
   - I traced the 2 lost hits to rewrite drift and listed the fix as v3 instead of tuning it in.
5. **True-premise end-to-end run** ([c543f5a](https://github.com/Abhinawap/double-take/commit/c543f5a), [e01fcbb](https://github.com/Abhinawap/double-take/commit/e01fcbb)). This was the only end-to-end test of false alarms.
6. **Blind labelling** ([2bde5cc](https://github.com/Abhinawap/double-take/commit/2bde5cc), [bfe6186](https://github.com/Abhinawap/double-take/commit/bfe6186)). A seeded sample gave 30 judge verdicts and 32 grade checks. I committed the key first, then my labels before opening it.
7. **Corrections and claim-line check** ([72fc93c](https://github.com/Abhinawap/double-take/commit/72fc93c), [e9ba683](https://github.com/Abhinawap/double-take/commit/e9ba683)). I gave a reason for each correction and left the blind file unchanged. I also closed Turpin as ungradable.
8. **Streamlit app** ([7aa2dea](https://github.com/Abhinawap/double-take/commit/7aa2dea)). I built Live and Replay modes on `stability.check()`, with a progress hook for each stage of the wait.
9. **Web front end** ([39a4bd0](https://github.com/Abhinawap/double-take/commit/39a4bd0), [06bfc04](https://github.com/Abhinawap/double-take/commit/06bfc04), [d465c64](https://github.com/Abhinawap/double-take/commit/d465c64)). I compared three result screens and chose the chat thread, then restyled it after Das Programm: square corners, hairline rows, and orange only for the warning and the active item. Live mode runs the Python check and streams its progress.
10. **Warning layout** ([5f6c88a](https://github.com/Abhinawap/double-take/commit/5f6c88a)). Of three layouts I chose A. It shows the two claims with the differing term marked, opens each full answer on its own, and asks "Which one matched your notes?"
11. **Frame step** ([356bc77](https://github.com/Abhinawap/double-take/commit/356bc77), [029f592](https://github.com/Abhinawap/double-take/commit/029f592), [231406e](https://github.com/Abhinawap/double-take/commit/231406e)). `frame()` runs only after DIFFERENT, and I left the judge frozen at v2.
    - Four prompt versions followed. f1 invented a reason for Breznitz. f2 gave a reason only when both answers gave one.
    - f3 named a topic, checked in code, but only 1 Breznitz run in 3 gave a good topic. f4 drops the topic.
    - Replays 1 and 3 keep their f3 frames.
12. **Checks** ([3adda3e](https://github.com/Abhinawap/double-take/commit/3adda3e), [40c222b](https://github.com/Abhinawap/double-take/commit/40c222b), [055457d](https://github.com/Abhinawap/double-take/commit/055457d)).
    - CI tests the committed tree, not the working copy.
    - A copy check fails if a UI string drifts from `app.py` or `stability.py`.
    - React Doctor's score went from 68 to 100.

## AI assistance

- **Claude Code (Claude Opus)** helped write the spike and evaluation scripts, draft the detect, judge and frame prompts, build the labelling sheet, both front ends and the CI, draw the system diagram, and draft the docs and this README.
  - I made the design decisions in question-by-question interviews in which Claude generated the questions. They are recorded in `docs/notes/project-brief.md` and the ADRs.
  - On the web prototype, I chose the chat layout, warning layout A, the Das Programm styling and each frame version from f1 to f4, and I accepted or rejected each React Doctor fix.
  - I labelled the 30 verdicts and 32 grades blind and made the corrections in `corrections.md`.
  - Claude drafted the claim-line marks and notes, and I checked each pair against the full answers.
  - Claude re-checked the 144 right/wrong marks from the spike's model grader, because the grader's replies weren't saved. It agreed with 142. The other 2 gave the right value but cited an invented source. I set the rule to grade the value and note the source, and confirmed both by hand.
- **gpt-oss-120b** is the system's own model. It played no part in building the project.

## Course context

This started as IIS Assignment 2. The submitted state is tag [`a2-submission`](https://github.com/Abhinawap/double-take/tree/a2-submission). It includes the Streamlit app (`app.py`), which still exists here as the source the web copy check compares against. The development record above covers the submitted work in steps 1 to 8.

## Additional files

- `docs/notes/project-brief.md` holds the design, evidence and decisions. `GLOSSARY.md` defines the terms, and `docs/adr/` records the design decisions.
- `docs/img/` holds the README images, the diagram's HTML source and the script that recorded the demo GIF. `docs/report/` holds the submitted report's diagram and storyboard screenshots.
- `prototype/spike_*.md` files hold the results of each run, and `prototype/pipeline_runs/` holds the full JSON records of the end-to-end runs.
- `prototype/labelling/` holds the blind labelling sheet, key, labels, corrections and claim-line check.
- `web/AGENTS.md` lists the web checks and the mock model.
