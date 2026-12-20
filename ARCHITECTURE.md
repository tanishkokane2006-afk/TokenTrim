# Architecture — TokenTrim by Meterline

## System Diagram

```mermaid
flowchart TD
    U[Visitor Browser] -->|1. Plain English <=1k chars| INTAKE[POST /api/intake]
    U -->|2. Manual Edits + localStorage| CALC[Pure TS Cost Engine]
    INTAKE -->|DB Rate Limit + Atomic $2/day Cap| LLM[External LLM API]
    LLM -->|JSON| ZOD[Zod + Catalog Validator]
    ZOD -->|Inferred Fields for Review| U
    U -->|Confirm Fields| CALC
    CALC -->|Deterministic Report| UI[Results + Recharts + Conditional CTA]
    UI -->|Optional Lead Submit| LEADS[POST /api/leads]
    LEADS -->|Recompute Server-Side| CALC
    LEADS -->|Store PII + Slug| PG[(Supabase / Neon Postgres)]
    LEADS -->|Send Report Link| RESEND[Resend Email API]
    SHARE[GET /r/slug] -->|Strip email & company| PG
    SHARE -->|Render Public Page| PUB[Public Report + Check Your Stack CTA]
    OG[GET /r/slug/opengraph-image] -->|next/og ImageResponse| PG
```

## Data Flow: Plain-English Input to Final Report

1. **Optional Plain-English Extraction:** Visitor enters up to 1,000 characters in `WorkloadOptimizer`. `POST /api/intake` checks the DB-backed IP rate limit (`10 req/min`), verifies `AI_ENABLED !== "false"`, atomically reserves `$0.03` worst-case budget in Postgres (`daily_llm_spend`) against the `$2.00/day` app cap, wraps the text in `<untrusted_user_description>` tags, calls the configured provider (`12s` timeout), reconciles actual token spend, and validates JSON via `IntakeLLMResponseSchema` + `MODEL_BY_ID`.
2. **Mandatory Human Review:** Extracted lines appear in a staging panel with amber `Inferred` badges on fields the LLM defaulted. No cost math executes until the user edits/confirms. On any failure, timeout, invalid JSON, `AI_ENABLED=false`, or cap hit, the UI falls back cleanly to the manual form with a clear banner.
3. **Deterministic Cost Calculation:** `optimizeWorkloads()` (`src/lib/cost-engine.ts`) runs purely in-memory with zero I/O.
4. **Sequential Lever Order (Zero Double Counting):**
   - **Step 1 — Model Downgrade:** Switch to the cheapest qualifying model for that `taskType` and `qualityRequirement` (`unsupported` models such as 3B models on `code_generation`/`agentic` are excluded).
   - **Step 2 — Prompt Caching:** Applied strictly on the *post-downgrade* model using real cache write/read prices (never credited on a replaced model).
   - **Step 3 — Batch Pricing:** Provider 50% batch discount applied *only* to the remaining non-cached share (`uncachedInput + output`).
   - **Step 4 — Difficulty Routing:** For `balanced` workloads not already on `budget`, 35% easy real-time non-cached queries route to the cheapest qualifying `budget` model while 65% stay on target (`0%` routing for `frontier`).
   - **Step 5 — Meterline Committed Capacity:** Flat 20% off remaining post-routing spend.
5. **Post-Results Lead Capture & Public Share:** Only after results render does `LeadCaptureForm` appear. `POST /api/leads` enforces rate limiting, validates via Zod, **recomputes** the report server-side, generates an unguessable 12-char `base64url` slug, stores in Postgres (`reports` + `leads`), and dispatches a Resend email. `/r/[slug]` uses `getPublicReportBySlug` + `sanitizePublicReport` so `email`, `company`, and `role` never reach public HTML or OG images.

## Rationale for Key Modeling Assumptions

- **90% cache hit rate:** Steady traffic keeps repeated system prompts and tool schemas warm across 5–30 minute provider TTLs (~90% cache reads, ~10% TTL refresh writes).
- **720 requests/month threshold:** `720 req/month` equals roughly `1 request/hour`; below this cadence, 5–30 minute caches expire between calls, so effective cache hit rate scales down linearly toward `0%` at `1 req/month`.
- **35% / 65% routing split:** In real-world `"good enough is fine"` workloads, ~35% of real-time turns are short greetings, formatting, or simple lookups safely handled by a budget model, while 65% stay on the stronger target model. Strictly disabled (`0%`) when `"must stay frontier"` is selected.
- **DeepSeek off-peak treated as batch:** DeepSeek publishes no separate 24h Batch API SKU and instead discounts off-peak hours (all times outside 01:00–04:00 & 06:00–10:00 UTC Mon–Fri) by 50%, mapping directly to the waitable-24h share.

## Stack Justification

- **Next.js App Router + TypeScript (`strict`):** One full-stack codebase for SSR public `/r/[slug]` pages, built-in `next/og` image generation, and server-only API routes so keys stay off the client. Strict TypeScript catches pricing/schema mismatches across UI, API, and pure engine at compile time.
- **Tailwind CSS + Recharts:** Zero runtime CSS-in-JS cost (strong mobile Lighthouse Performance) and responsive SVG charts paired with an `sr-only` data table for screen-reader accessibility.
- **Zod + Vitest:** Single source of truth for request validation and LLM JSON checks; fast deterministic unit testing.
- **Postgres (`pg` on Supabase/Neon) + Resend:** Durable relational persistence and transactional email without ORM build overhead.

## Bounding LLM Cost, Abuse & Latency

1. **Input & output caps:** `MAX_INTAKE_CHARS = 1000` enforced client- and server-side; `max_tokens = 1200`; `<untrusted_user_description>` prompt-injection isolation.
2. **Distributed DB-backed rate limiting:** `checkRateLimit()` stores sliding window counters in Postgres `rate_limits` (`10 req/min` per IP on `/api/intake` and `/api/leads`), holding consistently across Vercel serverless instances. *(When `DATABASE_URL` is absent in local dev only, it uses an in-memory `Map`, which does not share state across lambdas; in `NODE_ENV=production`, missing `DATABASE_URL` fails loudly with HTTP `503` on `/api/health`, `/api/intake`, and `/api/leads` rather than silently using memory.)*
3. **Atomic daily spend cap (`$2.00/day` app cap under `$5/day` ceiling):** Before calling the LLM, `reserveDailyLlmBudgetUsd()` executes a single conditional `UPDATE daily_llm_spend SET spent_usd = spent_usd + $2 ... WHERE spend_date = $1 AND spent_usd + $2 <= $3` so concurrent requests cannot race past the cap. Once reached, `/api/intake` returns HTTP `429` (`DAILY_CAP_REACHED`) and the UI disables AI extraction with a manual-builder banner. Paired with a hard `$5/day` provider-side budget limit.
4. **Latency bound:** `AbortSignal.timeout(12_000)` prevents hanging lambdas and triggers clean fallback.

## Scaling to 10,000 Reports / Day

At 10,000 reports/day (~7 reports/min avg, ~30–50/min peak):
- **Rate limiter:** Move `rate_limits` from Postgres hot-row updates to Upstash Redis (`@upstash/ratelimit`) to avoid row lock contention.
- **Database & Edge Caching:** Enable PgBouncer / Neon transaction pooling (`pool_mode=transaction`) and serve `/r/[slug]` + `/r/[slug]/opengraph-image` with `Cache-Control: public, s-maxage=86400, immutable` since report snapshots are immutable.
- **LLM Intake:** 10k extractions/day at ~$0.002–$0.01/call exceeds the $2/day demo cap—raise the cap with dedicated budget, add Turnstile bot protection on `/api/intake`, or pre-parse common templates deterministically before invoking the LLM.
- **Email:** Offload Resend calls to an async queue/webhook worker so email provider latency never blocks `POST /api/leads`.
