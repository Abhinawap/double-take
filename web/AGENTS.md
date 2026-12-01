<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Checks and live testing

- `pnpm check`: Next's generated route types (`next typegen`), typecheck, a check that every string in `lib/copy.ts` appears word for word in `../app.py` or `../stability.py`, and the Vitest tests (`pnpm test`). The pre-commit hook and CI (`../.github/workflows/check.yml`, on the committed tree) run it.
- `pnpm doctor` (add `--verbose` for each finding's location): React Doctor's React lint score and findings. CI (`../.github/workflows/react-doctor.yml`) runs it on pushes to `main` and `prototype/ui` and on PRs, advisory only. Fix findings, don't suppress them; each rule's fix recipe is at `https://www.react.doctor/prompts/rules/react-doctor/<rule>.md`.
- Live mode without a key or API cost: `python3 scripts/mock-llm.py &` then `LLM_API_KEY=x LLM_BASE_URL=http://127.0.0.1:8765 pnpm dev`. A question containing "five" gets the warning, "boom" an API error, anything else a plain answer.
- Saved runs need no key: `pnpm dev`, then `/check?run=<N>`, where N is the replay filename's leading number. Check UI changes there with the Playwright MCP.
