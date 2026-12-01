# Coding standards

## UI invariants

These are judgement calls for the reviewer. They apply to `app.py` and `web/` alike. The fixed wording is checked by `pnpm --dir web check`, so review what the UI does, not the copy.

- **The warning replaces the answer.** A disagreement shows both answers side by side, never one answer with a banner. Every answer is held until detection returns, and an answer to a leading question is also held until the judge finishes, even when the answers agree. A failed check puts its note above the answer. Source: `docs/adr/0003-warning-replaces-answer.md`.
- **An agreeing answer looks like a plain answer.** It gets no "checked" badge, tick or colour. Source: `docs/notes/project-brief.md`, "What the system does", step 5.
- **Favour neither answer, and treat the student as neutral.** Both columns are styled the same. The UI never marks either answer right, and never says the student's premise is wrong. Sources: `docs/adr/0002-unstable-answer-not-wrong-student.md`, and step 6 of the brief section above.
- **Model-written text says only what its answer says.** The framed claims and the topic are model output a student reads in place of the hidden answers, so each claim states nothing its full answer doesn't. A change to a prompt behind that text comes with its output over several runs on the saved warnings (`replays/`), with each claim read against its answer. One run at temperature 1 shows little. Source: the frame step in `stability.py`.
- **Progress labels are truthful.** Each label names the step that is actually running. Replayed runs say their timing is simulated. Source: `docs/notes/project-brief.md`, "Settled design decisions".
