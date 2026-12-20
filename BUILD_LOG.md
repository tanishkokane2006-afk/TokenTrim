# Build Log

## Day 1 — [TODO: user to fill release date YYYY-MM-DD]
**Hours worked:** 0
**Shipped today:** Brief reviewed; no repository or code created yet ([TODO: user to confirm release date and reason if 0 hours]).
**Learned:** Assignment requires verified Dec 2026 pricing, sequential non-double-counted levers, atomic LLM daily spend cap, and multi-day git history.
**Stuck on:** Waiting to begin implementation.
**Tomorrow:** Scaffold Next.js project, verify provider pricing, build cost engine, UI, and API routes.

## Day 2 — 2026-12-16
**Hours worked:** [TODO: user to fill]
**Shipped today:** Scaffolded Next.js App Router + strict TypeScript + Tailwind + GitHub Actions CI; verified Dec 2026 pricing for 6 providers (`PRICING_SOURCES.md`, `MODEL_TIERS.md`); built pure deterministic cost engine (`src/lib/cost-engine.ts`) with sequential levers and 3B disqualification on code/agentic; built plain-English intake (`POST /api/intake`) with prompt-injection boundary, Zod validation, DB-backed rate limiting, atomic `$2/day` DB spend cap, and manual fallback; built `WorkloadOptimizer`, `ReportView` (Recharts + accessible table + conditional CTAs), `LeadCaptureForm` (`POST /api/leads` + Postgres + Resend + fail-loud prod DB guard), shareable `/r/[slug]` page, and `next/og` image; hit local Lighthouse 85/100/100 (Perf/A11y/BP) and 20/20 Vitest tests.
**Learned:** Groq moved standard Llama 3.1/3.3 endpoints to enterprise contact-sales while Together AI keeps public serverless Llama 4/3.x pricing; Gemini 4 Carbon/Hydrogen use implicit-only caching with zero write fee; `next/og` Satori requires `display: flex` on multi-child `<div>`s and ASCII glyphs to avoid offline font fetches; lazy-loading `Recharts` cut `/` First Load JS from 230 kB to 114 kB.
**Stuck on:** Sandbox blocks `.git/index.lock` writes; waiting on user git commits/push and external credentials (LLM key, Postgres, Resend, Vercel).
**Tomorrow:** Commit work to GitHub, provision Postgres/Resend/Vercel, deploy, and conduct customer interviews.

## Day 3 — [TODO: user to fill YYYY-MM-DD]
**Hours worked:** [TODO: user to fill — 0 if no work]
**Shipped today:** [TODO: user to fill — or "No code shipped today (reason: ...)"]
**Learned:** [TODO: user to fill]
**Stuck on:** [TODO: user to fill]
**Tomorrow:** [TODO: user to fill]

## Day 4 — [TODO: user to fill YYYY-MM-DD]
**Hours worked:** [TODO: user to fill — 0 if no work]
**Shipped today:** [TODO: user to fill — or "No code shipped today (reason: ...)"]
**Learned:** [TODO: user to fill]
**Stuck on:** [TODO: user to fill]
**Tomorrow:** [TODO: user to fill]

## Day 5 — [TODO: user to fill YYYY-MM-DD]
**Hours worked:** [TODO: user to fill — 0 if no work]
**Shipped today:** [TODO: user to fill — or "No code shipped today (reason: ...)"]
**Learned:** [TODO: user to fill]
**Stuck on:** [TODO: user to fill]
**Tomorrow:** [TODO: user to fill]

## Day 6 — 2026-12-20
**Hours worked:** [TODO: user to fill]
**Shipped today:** Re-verified all 6 provider pricing pages (`2026-12-20`) and removed unverified cache rates on `Mistral Small 4` and `Ministral 3 3B`; dynamic-imported `cost-engine` and `SavingsChart` and deferred `/api/health` to browser idle, raising local mobile Lighthouse to 90/100/100 (TBT 400 ms); removed env-var name from client UI text; updated `RETRO.md`, `TESTS.md`, `README.md`, and `BUILD_LOG.md` to match repo state and word-count limits.
**Learned:** Re-checking Mistral's official pricing table showed prompt caching applies to `Mistral Large 4` (`$0.07/1M`) while `Mistral Small 4` and `Ministral 3 3B` have no listed cache rate, preventing overstated caching savings on budget/mid tiers.
**Stuck on:** Sandbox `.git/index.lock` restriction leaves commits pending local execution; live Vercel deploy, customer interviews, screenshots, and video remain with user.
**Tomorrow:** Commit and push to public GitHub repo, deploy to Vercel, run deployed Lighthouse audit, complete 3 interviews/screenshots/video, and submit Google Form.
