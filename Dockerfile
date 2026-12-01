# Saved runs need no key; live mode needs -e LLM_API_KEY (plus LLM_BASE_URL/LLM_MODEL for Gemini).
FROM node:22-slim
# stability.py is stdlib only, so python3 without pip is enough
RUN apt-get update && apt-get install -y --no-install-recommends python3 ca-certificates && rm -rf /var/lib/apt/lists/* && corepack enable
# run from web/ so corepack picks the pnpm pinned in its package.json; the app reads ../stability.py and ../replays
WORKDIR /app/web
COPY web/package.json web/pnpm-lock.yaml web/pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY stability.py /app/
COPY replays /app/replays
COPY web ./
RUN pnpm build
EXPOSE 3000
CMD ["pnpm", "start"]
