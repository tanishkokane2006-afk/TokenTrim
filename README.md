# TokenTrim by Meterline — LLM Cost Optimizer

TokenTrim is a free, zero-login LLM cost audit tool built for engineering leaders and AI product teams at seed-to-Series B startups. Visitors describe their AI workloads in plain English or enter token volumes across six providers to receive a deterministic, non-double-counted savings roadmap, an optional emailed report, and a shareable public URL with a dynamic Open Graph summary card.

- **Live URL:** https://token-trim-lqz1.vercel.app/
- **Demo Video:** https://drive.google.com/file/d/1p5HnsU8KrTAtf5_lLC-cBW616YtFjM68/view?usp=sharing 

## Problem

AI teams frequently overpay by 50–85% on LLM inference by running high-volume background tasks on flagship models, leaving prompt prefixes uncached, ignoring 24-hour batch discounts, and lacking visibility into difficulty routing or committed-use discounts. Conversely, naive cost calculators multiply independent discount percentages together and promise impossible >100% savings.

## Architecture & Tech Stack

- **Frontend & SSR:** Next.js 15 (App Router), React 19, strict TypeScript (`noUncheckedIndexedAccess: true`), Tailwind CSS v4, Recharts (lazy-loaded via `next/dynamic` with an `sr-only` accessible table alternative), Lucide React icons.
- **Validation & Testing:** Zod schemas for API/LLM boundaries; Vitest (`20` unit tests) for cost math, intake validation, rate limiting, and PII stripping.
- **Backend & Storage:** Next.js Route Handlers (`/api/intake`, `/api/leads`, `/api/health`) backed by Neon Postgres (`pg` pool across `reports`, `leads`, `daily_llm_spend`, and `rate_limits`), `next/og` (`ImageResponse`) for dynamic `1200x630` PNG cards, and Resend for transactional emails.
- **Abuse Controls:** Server-only LLM calls (`AI_ENABLED=false` kill switch), 1,000-character input cap, prompt-injection delimiter wrapping, DB-backed per-IP sliding-window rate limits (`10 req/min`), and an atomic SQL `$2.00/day` spend reservation (`UPDATE ... WHERE spent_usd + $2 <= $3`) under a `$5/day` provider ceiling.

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for the Mermaid diagram, data flow, and 10k reports/day scaling plan.

## Cost-Saving Logic & Key Assumptions

Every report runs through [`src/lib/cost-engine.ts`](src/lib/cost-engine.ts) (pure deterministic TypeScript, zero LLM math) in a strict sequential order so zero dollars are double-counted:

1. **Model Downgrade:** Switch to the cheapest qualifying model for the line's `taskType` and `qualityRequirement` (`3B` models are marked `unsupported` for `code_generation` and `agentic` tasks).
2. **Prompt Caching:** Apply the *post-downgrade* model's real cache write/read rates (`PRICING_SOURCES.md`) to `repeatedPrefixPct` (never credited on a replaced model; `90%` hit rate at `>=720 req/mo`, scaled down linearly below `720 req/mo`; conservatively `0%` where no cache rate is published).
3. **24h Batch Pricing:** Apply the provider's 50% batch discount only to the remaining non-cached share (`DeepSeek` off-peak 50% discount is mapped to the waitable-24h share).
4. **Difficulty Routing:** For `"good enough is fine"` (`balanced`) workloads above budget tier, route `35%` easy real-time non-cached queries to a budget model while `65%` stay on target (`0%` routing for `"must stay frontier"`).
5. **Meterline Committed Capacity:** Apply a flat `20%` committed-use discount to the remaining post-routing spend.

## Screenshots

1. **Workload Intake & Multi-Line Builder**

   ![Workload Intake and Multi-Line Builder](docs/screenshots/01-intake-builder.png)

2. **Savings Report, Lever Chart & Per-Line Breakdown**

   ![Savings Report, Lever Chart and Per-Line Breakdown](docs/screenshots/02-savings-report.png)

3. **Shareable Public Report & Dynamic OG Card**

   ![Shareable Public Report and Growth Loop CTA](docs/screenshots/03-shareable-og.png)

## Quick Start

### 1. Install & Run Locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). With `DATABASE_URL` configured (e.g., your Neon `dev` branch), run [`db/schema.sql`](db/schema.sql) once or let the first API call initialize the four tables (`reports`, `leads`, `daily_llm_spend`, `rate_limits`). In `NODE_ENV=production`, a missing `DATABASE_URL` fails loudly with HTTP `503`.

### 2. Environment Variables (Names Only)

See [`.env.example`](.env.example):

| Variable | Purpose | Required in Prod |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | Base URL for share links & absolute `og:image` tags | Yes |
| `DATABASE_URL` | Pooled Postgres connection string (Neon `production` branch) | Yes |
| `AI_ENABLED` | Set `"false"` to disable AI intake cleanly | Yes |
| `AI_PROVIDER` | `"openai"`, `"anthropic"`, or `"gemini"` | When `AI_ENABLED=true` |
| `LLM_MODEL` | Optional intake model override (defaults to `gemini-3.1-flash-lite` for Gemini) | Optional |
| `LLM_API_KEY` | Server-side API key for plain-English intake | When `AI_ENABLED=true` |
| `DAILY_LLM_SPEND_CAP_USD` | Hard daily cap in USD (default `2.00`, ceiling `5.00`) | Yes |
| `RESEND_API_KEY` | Resend transactional email API key | Yes |
| `RESEND_FROM_EMAIL` | Verified sender address in Resend | Yes |
| `NEXT_PUBLIC_METERLINE_BOOKING_URL` | Booking link for `>$1,000/mo` savings CTA | Optional |

### 3. Verify & Deploy to Vercel

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Deploy by connecting the GitHub repo to Vercel, setting the environment variables above (using the **pooled URL of the Neon `production` branch** for `DATABASE_URL`), and running [`db/schema.sql`](db/schema.sql) against `production`.

## Decisions (5 Non-Trivial Trade-Offs)

1. **Strict sequential lever waterfall vs. independent multipliers:** Multiplying 70% downgrade + 90% caching + 50% batch + 20% commit independently creates impossible >100% savings. TokenTrim sequences levers strictly (`downgrade -> caching on new model -> batch on non-cached share -> routing -> 20% commit`) so every dollar is counted once.
2. **AI strictly for extraction, zero LLM in cost math:** LLMs hallucinate arithmetic and pricing. TokenTrim limits the LLM to structured JSON extraction (validated by Zod against known catalog IDs) and forces a user review step with `Inferred` badges before running deterministic TypeScript math.
3. **Conservative `0%` cache credit without published rate cards + `0%` routing on `frontier`:** Together AI serverless Llama, `Mistral Small 4`, and `Ministral 3 3B` have no published cached-input rate card (`0%` modeled), and routing 35% of queries to a small model would violate `"must stay frontier"`. We sacrifice inflated savings numbers for credibility with skeptical CTOs.
4. **Server-side report recomputation on lead submission:** `/api/leads` accepts raw workload inputs—not client-computed totals—and re-runs `optimizeWorkloads()` on the server before saving to Postgres. This prevents users from forging fake "$500k saved" public OG cards.
5. **Standard `pg` pool over ORM overhead:** With four simple tables (`reports`, `leads`, `daily_llm_spend`, `rate_limits`), raw parameterized SQL via `pg` works identically on Neon and Supabase without build-time codegen or migration lock-in.
