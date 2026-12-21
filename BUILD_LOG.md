# Build Log

## Day 1 — [TODO: personal reflection — brief release date YYYY-MM-DD]
**Hours worked:** 0
**Shipped today:** Brief reviewed; no repository or code created yet ([TODO: personal reflection — confirm release date and reason for 0 hours]).
**Learned:** Assignment requires verified Dec 2026 pricing, sequential non-double-counted levers, atomic LLM daily spend cap, and multi-day git history.
**Stuck on:** Waiting to begin implementation.
**Tomorrow:** Scaffold Next.js project, verify provider pricing, build cost engine, UI, and API routes.

## Day 2 — 2026-12-16
**Hours worked:** [TODO: personal reflection — actual hours]
**Shipped today:** Scaffolded Next.js App Router + strict TypeScript + Tailwind + GitHub Actions CI; verified Dec 2026 pricing for 6 providers (`PRICING_SOURCES.md`, `MODEL_TIERS.md`); built pure deterministic cost engine (`src/lib/cost-engine.ts`) with sequential levers and 3B disqualification on code/agentic; built plain-English intake (`POST /api/intake`) with prompt-injection boundary, Zod validation, DB-backed rate limiting, atomic `$2/day` DB spend cap, and manual fallback; built `WorkloadOptimizer`, `ReportView`, `LeadCaptureForm`, shareable `/r/[slug]` page, and `next/og` image.
**Learned:** Groq moved standard Llama 3.1/3.3 endpoints to enterprise contact-sales while Together AI keeps public serverless Llama 4/3.x pricing; Gemini 4 Carbon/Hydrogen use implicit-only caching with zero write fee; `next/og` Satori requires `display: flex` on multi-child `<div>`s and ASCII glyphs to avoid offline font fetches.
**Stuck on:** Waiting on external credentials (LLM key, Postgres, Resend, Vercel) and git commits outside the sandbox.
**Tomorrow:** Re-verify pricing, optimize mobile Lighthouse TBT, and prepare deployment.

## Day 3 — [TODO: personal reflection — YYYY-MM-DD]
**Hours worked:** [TODO: personal reflection — 0 if no work]
**Shipped today:** [TODO: personal reflection — or "No code shipped today (reason: ...)"]
**Learned:** [TODO: personal reflection]
**Stuck on:** [TODO: personal reflection]
**Tomorrow:** [TODO: personal reflection]

## Day 4 — [TODO: personal reflection — YYYY-MM-DD]
**Hours worked:** [TODO: personal reflection — 0 if no work]
**Shipped today:** [TODO: personal reflection — or "No code shipped today (reason: ...)"]
**Learned:** [TODO: personal reflection]
**Stuck on:** [TODO: personal reflection]
**Tomorrow:** [TODO: personal reflection]

## Day 5 — 2026-12-20
**Hours worked:** [TODO: personal reflection — actual hours]
**Shipped today:** Re-verified all 6 provider pricing pages (`2026-12-20`) and removed unverified cache rates on `Mistral Small 4` and `Ministral 3 3B`; dynamic-imported `cost-engine` and `SavingsChart` and deferred `/api/health` to browser idle, lifting local mobile Lighthouse from 85 to 97/100/100 (TBT 190 ms); removed env-var name from client UI text; passed 20/20 Vitest tests.
**Learned:** Re-checking Mistral's official pricing table showed prompt caching applies to `Mistral Large 4` (`$0.07/1M`) while `Mistral Small 4` and `Ministral 3 3B` have no listed cache rate; lazy-loading Recharts + `cost-engine` cut `/` First Load JS from 230 kB to 112 kB.
**Stuck on:** Needed live Postgres and LLM API key to verify `/api/intake` and `/api/leads` end-to-end against real services.
**Tomorrow:** Connect Neon Postgres + Gemini API key, create `dev` branch, and run full live integration tests.

## Day 6 — 2026-12-21
**Hours worked:** [TODO: personal reflection — actual hours]
**Shipped today:** Installed `neon@9.22.2` CLI, Neon skills, and Neon MCP server for `antigravity`; linked project `TokenTrim` (`misty-morning-73025322`), created `dev` branch (`br-solitary-sea-bihgzxxr`) from `production`, and applied `db/schema.sql`; fixed Gemini default intake model from `gemini-3.5-flash-lite` to `gemini-3.1-flash-lite` after testing the live `/v1beta/models` endpoint; verified full browser UI flow, `test@example.com` lead capture, Neon `run_sql` rows, rate limiting, daily spend cap, lint, build, and Lighthouse.
**Learned:** Live Gemini API keys expose `gemini-3.1-flash-lite` rather than `gemini-3.5-flash-lite`, proving live integration testing catches model-ID drift that unit mocks miss.
**Stuck on:** `RESEND_API_KEY` not yet configured for live email sending; sandbox blocks `.git/index.lock` writes, so final git commits/push and Vercel deploy await local terminal execution.
**Tomorrow:** Commit and push to public GitHub repo, deploy to Vercel with `production` pooled `DATABASE_URL`, run deployed Lighthouse, complete 3 customer interviews/screenshots/video, and submit Google Form.
