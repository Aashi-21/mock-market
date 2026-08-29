# PAUSE

Daily one-minute Media and Information Literacy game for **Patchamomma 2026**.

Players land in a realistic information situation and choose what to do next — share, check the original source, compare, or wait. Choices move **Speed**, **Influence**, and **Trust**. Streaks and a Pause Index keep the loop competitive. AI can write new situations; it is not a truth oracle.

## Run locally

```bash
# API — http://localhost:8787
cd pause/api
cp .env.example .env
pnpm install
pnpm dev

# Web — http://localhost:5174
cd pause/web
pnpm install
pnpm dev
```

Open http://localhost:5174 — join with a display name, play today’s card, inspect the board and monthly profile.

```bash
cd pause/api && pnpm test
```

Optional: put a Google AI Studio Gemini key in `pause/api/.env` as `GEMINI_API_KEY`. The **Studio** control on the board can then run curator → writer → safety agents.

## What is in the prototype

| Screen | Loop |
| --- | --- |
| Today | One shared daily scenario (Asia/Kolkata date) |
| Decision | Four actions with Speed / Influence / Trust trade-offs |
| Aftermath | Simulated reach, then a later reveal and a skill debrief |
| Streak | Consecutive local calendar days; gaps reset |
| Board | Pause Index = trust + evidence-seeking mix + streak |
| You | Monthly pattern: unverified shares vs cited official warnings |
| Data | Synthetic scenario library + BigQuery DDL and Looker SQL |

The library includes cases where **sharing a cited official warning is the responsible fast move** (cyclone bulletin). Slow is not automatically moral.

## Patchamomma / Google Cloud map

| Requirement | This repo |
| --- | --- |
| Data-driven | Event model in `pause/data/bigquery/` — scenarios, players, plays. Queries separate **retention** from **unverified share rate**. |
| Synthetic data | 12 authored situations in `pause/data/scenarios.json` plus seeded community players. |
| Gemini (AI Studio) | `POST /api/agents/generate` — writer + safety JSON agents (`pause/api/src/agents.ts`). |
| BigQuery | `schema.sql` + `queries.sql` + `scenarios.csv` ready to `bq load`. Free BQ sandbox / trial. |
| Firebase / Firestore | Document shape matches players / plays; local JSON store is the offline stand-in (`pause/api/local-db/`). |
| Cloud Run | `pause/Dockerfile` serves API + built web on `$PORT`. |
| ADK-style multi-agent | Curator (theme), Writer (scenario JSON), Safety (blocklist + optional Gemini review). Swap to Google ADK later without changing the game contract. |
| MCP Toolbox | Point MCP Toolbox at BigQuery `pause_mil` so an analyst agent can run `queries.sql`. |

Do not load confidential work data. Credits: use the program’s Google Cloud trial when you deploy.

## Deploy sketch (Cloud Run)

```bash
cd pause
docker build -t pause .
# then: gcloud run deploy pause --source . --region asia-south1
```

Set `GEMINI_API_KEY` as a Cloud Run secret if you want live generation. Without it, the daily library still plays.

## Design rules we kept from the brief

- Game first, not a true/false quiz.
- Habit = one minute a day + streak.
- AI generates situations and localization; human-style safety review sits in the pipeline.
- Impact metrics: completion, evidence-seeking, unverified amplification — not “got the ideology right.”
