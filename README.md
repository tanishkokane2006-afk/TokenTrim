# TokenTrim by Meterline — LLM Cost Optimizer

TokenTrim is a free, zero-login LLM cost audit tool built for engineering leaders and AI product teams at seed-to-Series B startups. Visitors describe their AI workloads in plain English or enter token volumes across six providers to get a deterministic, non-double-counted savings roadmap, an optional emailed report, and a shareable public URL with a dynamic OG summary card.

- **Live URL:** `[TODO: user to add deployed Vercel URL]`
- **Demo Video:** `[TODO: user to add demo video URL]`

## Screenshots

1. **Workload Intake & Multi-Line Builder** — `[TODO: user to capture docs/screenshots/01-intake-builder.png]`
2. **Savings Report, Lever Chart & Per-Line Breakdown** — `[TODO: user to capture docs/screenshots/02-savings-report.png]`
3. **Shareable Public Report & Dynamic OG Card** — `[TODO: user to capture docs/screenshots/03-shareable-og.png]`

## Quick Start

### 1. Install & Run Locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app works out of the box even with `AI_ENABLED=false` or no `DATABASE_URL` (using an in-memory fallback for local development; configure Postgres and Resend for persistent storage and transactional email).

### 2. Environment Variables

See [`.env.example`](.env.example):

| Variable | Purpose | Required in Prod |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | Base URL for share links & OG metadata | Yes |
| `DATABASE_URL` | Supabase or Neon Postgres connection string | Yes |
| `AI_ENABLED` | Set `"false"` to disable AI intake cleanly | Yes |
| `AI_PROVIDER` | `"openai"`, `"anthropic"`, or `"gemini"` | When `AI_ENABLED=true` |
| `LLM_API_KEY` | Server-side API key for plain-English intake | When `AI_ENABLED=true` |
| `DAILY_LLM_SPEND_CAP_USD` | Hard daily cap in USD (default `2.00`, max `5.00`) | Yes |
| `RESEND_API_KEY` | Resend transactional email API key | Yes |
| `RESEND_FROM_EMAIL` | Verified sender address in Resend | Yes |
| `NEXT_PUBLIC_METERLINE_BOOKING_URL` | Booking link for `>$1,000/mo` savings CTA | Optional |

### 3. Verify & Deploy to Vercel

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Deploy by connecting the GitHub repo to Vercel, adding the environment variables above in Project Settings, and running [`db/schema.sql`](db/schema.sql) (or letting the first API call auto-initialize tables via `ensureSchema`).

## Decisions (5 Non-Trivial Trade-Offs)

1. **Strict sequential lever waterfall vs. independent multipliers:** Multiplying 70% downgrade + 90% caching + 50% batch + 20% commit independently creates impossible >100% savings. TokenTrim sequences levers strictly (`downgrade -> caching on new model -> batch on non-cached share -> routing -> 20% commit`) so every dollar is counted once.
2. **AI strictly for extraction, zero LLM in cost math:** LLMs hallucinate arithmetic and pricing. TokenTrim limits the LLM to structured JSON extraction (validated by Zod against known catalog IDs) and forces a user review step with `Inferred` badges before running deterministic TypeScript math.
3. **Conservative `0%` serverless cache credit on Together AI Llama + `0%` routing on `frontier`:** Together AI does not publish a guaranteed per-1M cached-read rate card for serverless Llama, and routing 35% of queries to a small model would violate `"must stay frontier"`. We give up inflated savings numbers in favor of credibility with skeptical CTOs.
4. **Server-side report recomputation on lead submission:** `/api/leads` accepts raw workload inputs—not client-computed totals—and re-runs `optimizeWorkloads()` on the server before saving to Postgres. This prevents users from forging fake "$500k saved" public OG cards.
5. **Standard `pg` pool over ORM overhead:** With three simple tables (`reports`, `leads`, `daily_llm_spend`), raw parameterized SQL via `pg` works identically on Supabase and Neon without build-time codegen or migration lock-in.
