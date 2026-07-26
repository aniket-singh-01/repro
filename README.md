# Repro

The person who finds the bug is the one who triggers the fix.

A widget on your app lets any end user describe a problem in one sentence. Repro
bundles that complaint with the evidence their browser already captured — console
errors, failed requests, the click path that led there — and hands it to a Cursor
cloud agent pointed at your repo. The agent writes a test that fails against
unmodified code, then the fix, then opens a PR titled in the user's own words.

The failing test is the point. It is what makes a maintainer willing to merge code
that originated from a stranger's complaint: the PR carries proof that the reported
thing was real and is now not.

## Stack

- NestJS 11 + Prisma 7 + PostgreSQL 16
- BullMQ worker (Redis) — one agent run per job, so a slow investigation never
  blocks ingest
- `@cursor/sdk` cloud agents with `autoCreatePR`
- Deployed on Render via `render.yaml` (web + worker + Postgres + key-value)

## Local run

```bash
yarn install
docker compose up -d
cp .env.example .env          # then paste your CURSOR_API_KEY
yarn prisma:migrate
SEED_REPO_URL=https://github.com/<you>/<repo> yarn db:seed   # prints the install key

yarn dev:api      # http://localhost:4000
yarn dev:worker   # picks up investigations
```

Drop the printed tag on any page:

```html
<script src="http://localhost:4000/repro.js" data-install-key="pk_..."></script>
```

## Cost controls

Agent runs cost real credit, so three brakes are wired in before any run starts:

- **Dedupe.** Reports are fingerprinted on machine-observable evidence, not on the
  free text. Fifty users hitting one bug produce one agent run.
- **Per-project budget.** `Project.runBudget` (default 30) caps total runs.
- **Global concurrency.** `MAX_CONCURRENT_RUNS` caps how many agents run at once.

## Deploy

Push to GitHub, then point Render at the repo — `render.yaml` provisions everything.
`CURSOR_API_KEY` is marked `sync: false`, so set it in the Render dashboard on both
the web service and the worker.
