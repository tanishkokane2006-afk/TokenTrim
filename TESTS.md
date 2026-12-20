# Automated Tests

All automated tests run via **Vitest** (`npm test` / `npm run test`). No API keys, `.env`, or external database are required to run the suite.

## Test Suites (20 Tests Total)

### 1. [`src/lib/cost-engine.test.ts`](src/lib/cost-engine.test.ts) — `describe("cost-engine")` (9 tests)
- `computes exact baseline cost from official list pricing` — Verifies baseline monthly cost arithmetic against official per-1M input/output rates (`gpt-6.3-astra`).
- `never double counts levers: sum of savings + finalCost equals baselineCost and caching uses post-downgrade model` — Proves `downgradeSavings + cachingSavings + batchSavings + routingSavings + commitSavings + finalCost === baselineCost` and ensures caching savings are never credited on a replaced model.
- `applies batch discount ONLY to the non-cached share when both repeatedPrefixPct and waitablePct are 100%` — Verifies `batchSavings === 0` when 100% of tokens are in the cached prefix and `avgOutputTokens === 0`.
- `respects 'must stay frontier' quality requirement and disables routing downgrade` — Ensures `qualityRequirement: "frontier"` selects only `frontier`-rated models and forces `routingSavings === 0`.
- `conservatively applies 0% caching savings for Together AI Llama models without a published cache rate card` — Ensures `llama-3.2-3b-turbo` yields `cachingSavings === 0`.
- `scales effective cache hit rate down for low-volume workloads below 720 req/mo` — Verifies `computeEffectiveCacheHitRate()` scaling at `1`, `100`, `720`, and `10,000` req/mo.
- `aggregates multiple workload lines accurately and returns top 3 qualifying options` — Verifies multi-line totals, `annualSavings`, and Top 3 model alternatives.
- `never selects 3B-class models for code_generation or agentic tasks even under 'cheapest'` — Proves `ministral-3-3b` and `llama-3.2-3b-turbo` are excluded from both recommendations and Top 3 alternatives on `code_generation` and `agentic`.
- `produces sane 'cheapest that works' recommendations for every task type` — Checks all 6 task types under `cheapest` for non-`unsupported` models and lower optimized cost.

### 2. [`src/lib/intake.test.ts`](src/lib/intake.test.ts) — `describe("LLM intake validation & edge cases")` (7 tests)
- `accepts the standard sample description and validates a 2-line structured output` — Validates the brief's exact sample prompt (`40k chats` + `200k nightly ticket tagging`) and parses a 2-line structured response.
- `rejects empty and 5,000-char inputs via IntakeRequestSchema` — Rejects empty, whitespace-only, and 5,000-character inputs.
- `handles non-English input descriptions safely in schema and prompt wrapping` — Verifies French input passes `IntakeRequestSchema` and prompt instructions normalize output.
- `neutralizes delimiter breakouts and rejects prompt-injected JSON payloads` — Strips spoofed `</untrusted_user_description>` tags and rejects `{ "hacked": true }`.
- `rejects malformed JSON and triggers manual fallback` — Throws on invalid JSON from LLM output.
- `rejects hallucinated model IDs not present in verified catalog` — Rejects unknown `modelId` strings not in `MODEL_BY_ID`.
- `rejects out-of-bounds percentages or negative token counts via Zod` — Rejects `140%` / `-10%` percentages via `IntakeLLMResponseSchema`.

### 3. [`src/lib/security.test.ts`](src/lib/security.test.ts) — `describe("rate limiter and public share URL sanitisation")` (4 tests)
- `enforces sliding-window per-IP rate limits and resets after window expires` — Verifies per-IP blocking, IP isolation, and window reset.
- `strips email, company, and role PII from public report projection` — Verifies `sanitizePublicReport()` removes `email`, `company`, and `role`.
- `enforces atomic daily LLM budget cap across concurrent reservations` — Fires 100 concurrent `$0.03` reservations against a `$2.00` cap and confirms exactly 66 succeed (`<= $2.00`).
- `fails loudly in production when DATABASE_URL is missing` — Verifies `DatabaseNotConfiguredError` is thrown when `NODE_ENV=production` and `DATABASE_URL` is unset.

## How to Run

```bash
npm test
```
