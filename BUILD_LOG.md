# Build Log

## Day 1 — 2026-12-15
**Hours worked:** 0
**Shipped today:** Brief released and reviewed; no repository or code created yet before implementation started on Dec 16.
**Learned:** Assignment requires verified Dec 2026 pricing, sequential non-double-counted levers, an atomic LLM daily spend cap, and multi-day git history.
**Stuck on:** Waiting to begin scaffolding and pricing verification.
**Tomorrow:** Scaffold Next.js project, verify provider pricing, build cost engine, UI, and API routes.

## Day 2 — 2026-12-16
**Hours worked:** 4.5
**Shipped today:** Scaffolded Next.js App Router + strict TypeScript + Tailwind + GitHub Actions CI (`13:17`); verified Dec 2026 pricing for 6 providers (`PRICING_SOURCES.md`, `MODEL_TIERS.md`); built pure deterministic cost engine (`src/lib/cost-engine.ts`) with sequential levers and 3B disqualification on code/agentic; built plain-English intake (`POST /api/intake`) with prompt-injection boundary, Zod validation, DB-backed rate limiting, atomic `$2/day` DB spend cap, and manual fallback; built `WorkloadOptimizer`, `ReportView`, `LeadCaptureForm`, shareable `/r/[slug]` page, and `next/og` image; completed evening audit fixes through `22:06`.
**Learned:** Groq moved standard Llama 3.1/3.3 endpoints to enterprise contact-sales while Together AI keeps public serverless Llama 4/3.x pricing; Gemini 4 Carbon/Hydrogen use implicit-only caching with zero write fee; `next/og` Satori requires `display: flex` on multi-child `<div>`s and ASCII glyphs to avoid offline font fetches.
**Stuck on:** Waiting on external credentials (LLM key, Postgres, Resend, Vercel) and git commits outside the sandbox.
**Tomorrow:** Complete external account setup, re-verify pricing, optimize mobile Lighthouse TBT, and prepare deployment.

## Day 3 — 2026-12-17
**Hours worked:** 0
**Shipped today:** No code shipped today (paused between initial audit and external credential setup; zero repository file changes recorded).
**Learned:** Separating deterministic calculation code from external LLM/DB integration kept the core engine testable offline while awaiting credentials.
**Stuck on:** Pending external provider API keys, Neon Postgres provisioning, and Vercel deployment configuration.
**Tomorrow:** Re-verify rate cards and optimize bundle size once ready to resume.

## Day 4 — 2026-12-18
**Hours worked:** 0
**Shipped today:** No code shipped on Dec 18–19 (zero repository file changes recorded prior to Dec 20 verification pass).
**Learned:** Relying solely on local builds delayed spotting live API model drift (`gemini-3.5-flash-lite` vs `gemini-3.1-flash-lite`) until live integration.
**Stuck on:** External credentials not yet connected.
**Tomorrow:** Re-verify all 6 pricing pages, optimize mobile Lighthouse score, and create the first git commit.

## Day 5 — 2026-12-20
**Hours worked:** 1
**Shipped today:** Re-verified all 6 provider pricing pages (`2026-12-20`) and removed unverified cache rates on `Mistral Small 4` and `Ministral 3 3B`; dynamic-imported `cost-engine` and `SavingsChart` and deferred `/api/health` to browser idle (`21:47–21:59`), lifting local mobile Lighthouse from 85 to 97/100/100; removed env-var name from client UI text; passed 20/20 Vitest tests; made initial git commit (`0f9e7e5`) at `22:11` IST.
**Learned:** Re-checking Mistral's official pricing table showed prompt caching applies to `Mistral Large 4` (`$0.07/1M`) while `Mistral Small 4` and `Ministral 3 3B` have no listed cache rate; lazy-loading Recharts + `cost-engine` cut `/` First Load JS from 230 kB to 112 kB.
**Stuck on:** Needed live Postgres and LLM API key to verify `/api/intake` and `/api/leads` end-to-end against real services.
**Tomorrow:** Connect Neon Postgres + Gemini API key, create `dev` branch, and run full live integration tests.

## Day 6 — 2026-12-21
**Hours worked:** 5
**Shipped today:** Installed `neon@9.22.2` CLI, Neon skills, and Neon MCP server; linked project `TokenTrim`, created `dev` branch (`br-solitary-sea-bihgzxxr`) from `production`, and applied `db/schema.sql`; fixed Gemini default model to `gemini-3.1-flash-lite`; fixed stale `.next` / port 3000 loop and hardened Playwright/Lighthouse scripts; added `UpstreamLlmError` (429 quota reporting), `resolveAppBaseUrl()` Vercel fallback, `DATABASE_URL` cleanup + `/api/health` 503 reachability check, and regenerated `package-lock.json` (`f7c0351`, `29429df`, `19dac02`, `e2fcc71` green in CI); deployed `https://token-trim-lqz1.vercel.app/` with Neon `production` pooled `DATABASE_URL` and verified live `/api/health` (`200`), shareable `/r/0hxFAUO3LR2l` + OG PNG (`200`), rate limits (`429`), `production` Neon rows, and live mobile Lighthouse (`91/100/100`).
**Learned:** Live Gemini API keys expose `gemini-3.1-flash-lite` (not `3.5-flash-lite`), local tests pass even when production Vercel env vars point at `dev` or `localhost:3000`, and cross-platform `package-lock.json` must stay cleanly synced for `npm ci` on Ubuntu CI.
**Stuck on:** `RESEND_API_KEY` not yet set for live email sending; remaining items require real customer conversations, screenshots, demo video, and Google Form submission.
**Tomorrow:** Complete 3 real customer conversations (`CUSTOMER_CONVERSATIONS.md`), capture 3+ screenshots + demo video (`README.md`), push final multi-day git commits, and submit Google Form.
