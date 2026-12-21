# Retrospective

## 1. Hardest Bug

During end-to-end verification of the dynamic Open Graph image route (`/r/[slug]/opengraph-image`), `fetch()` threw `SocketError: other side closed` even though testing `new ImageResponse(...)` directly in Node succeeded and produced a 39 KB PNG.

First, I suspected `fontFamily: "sans-serif"` or CSS layout rules inside Satori. Probing with `curl` revealed two layered causes: first, the Unicode arrow (`→`) inside `opengraph-image.tsx` triggered Satori's runtime dynamic font loader to query `fonts.googleapis.com`, which failed offline inside the sandbox; second, after switching `→` to ASCII `->`, running `curl --noproxy "*"` surfaced Next.js's underlying Satori error: `Expected <div> to have explicit "display: flex" or "display: none" if it has more than one child node`. A badge `<div>` containing `{pct} Spend Reduction` compiled in JSX to two child text nodes without `display: "flex"`. Adding `display: "flex"` and collapsing JSX interpolations into single template strings fixed the route (`200 image/png`, 42,788 bytes). Later on Vercel, checking `production` rows revealed a second hidden bug where stale `DATABASE_URL` config threw `500` while `/api/health` still returned `200`, which led to adding the live `databaseReachable` health check.

## 2. A Decision Reversed

Originally, I planned to use **Groq** for hosted open-weight Llama models and model prompt caching uniformly across all six providers. While verifying Dec 2026 official pricing pages, I found that Groq moved standard Llama 3.1/3.3 endpoints behind enterprise contact-sales, and **Together AI** (which publishes transparent serverless Llama 4 and Llama 3.x pricing) does not publish a fixed cached-read rate card for serverless Llama. Similarly, re-checking Mistral's official rate card showed cached input pricing listed for `Mistral Large 4` (`$0.07/1M`), not for `Mistral Small 4` or `Ministral 3 3B`.

I reversed both assumptions by switching the hosted Llama provider to **Together AI** with `cacheReadPer1M = null` (`0%` modeled cache savings) and setting `cacheReadPer1M = null` on `Mistral Small 4` and `Ministral 3 3B`. I also reversed an initial choice to let 3B models qualify for every task type, introducing an `"unsupported"` tier so 3B models never qualify for `code_generation` or `agentic` tasks.

## 3. How the Intake Prompt Evolved

Early prompt drafts listed human-readable model names and allowed free-form JSON output. Testing edge cases in `src/lib/intake.test.ts` and against the live Gemini key exposed real issues: legacy phrasing like `"GPT-4-class models"` risked deprecated IDs outside the catalog; omitted token counts needed explicit tracking instead of silent guesses; prompt-injection strings or Markdown fences broke naive parsing; and our initial Gemini default (`gemini-3.5-flash-lite`) was absent from `/v1beta/models`, requiring a switch to `gemini-3.1-flash-lite`.

To fix these in `src/lib/intake.ts`, `buildIntakeSystemPrompt()` injects exact `MODEL_BY_ID` keys, maps legacy aliases (`"GPT-4"` -> `"gpt-6.3-astra"`, `"Claude Sonnet"` -> `"claude-sonnet-5-5"`), requires `inferredFields` so the UI highlights guesses with amber `Inferred` badges before calculation, instructs the model to normalize non-English descriptions into English schema fields, and wraps user input in `<untrusted_user_description>` tags. `wrapUntrustedUserDescription()` strips spoofed closing tags, and `parseAndValidateIntakeJson()` strips Markdown fences, validates via Zod, and rejects unknown `modelId`s. Live testing confirmed French and prompt-injection inputs returned safe schema-bounded JSON (`request_count` tracked in Neon), and adding `UpstreamLlmError` surfaced provider `429` quota failures cleanly instead of masking them as parse errors.

## 4. How AI Coding Tools Were Used, What Wasn't Trusted, and One Time AI Was Wrong

I used **Antigravity** (AI coding assistant) as a pair-programmer to scaffold the Next.js App Router structure, build Tailwind/Recharts components, draft Vitest suites, and search official Dec 2026 provider pricing pages.

I did **not** trust the AI's memory for model names, token prices, caching multipliers, or benchmark tiers—every price in `PRICING_SOURCES.md` and placement in `MODEL_TIERS.md` was verified from fetched web sources (`2026-12-16` and `2026-12-20`), and all cost math was isolated in deterministic TypeScript (`src/lib/cost-engine.ts`) with zero LLM involvement.

**Mistakes caught during audit & live testing:** I caught six concrete issues: (1) `gemini-4-carbon` and `gemini-4-hydrogen` had a 1.25x cache write surcharge despite Google documenting implicit-only caching; (2) 3B models qualified for `code_generation` and `agentic` under `"cheapest"`; (3) the daily spend cap used a non-atomic read-then-write instead of `UPDATE ... WHERE spent_usd + $2 <= $3`; (4) `Mistral Small 4` and `Ministral 3 3B` carried extrapolated cache prices absent from Mistral's official table; (5) `gemini-3.5-flash-lite` did not exist on `/v1beta/models` (`gemini-3.1-flash-lite` fixed it); and (6) `/api/health` masked broken production `DATABASE_URL` connections as `200 OK` until adding `databaseReachable` checks.

## 5. Self-Ratings (1–10, One Sentence Each)

- **Discipline:** **7/10** — Maintained clean separation between deterministic math, Zod boundaries, and unfabricated logs while losing two middle days (`Dec 17–19`) to credential wait time and finishing git cadence across fewer than five distinct commit dates so far.
- **Code Quality:** **9/10** — Kept the cost engine completely free of side effects in strict TypeScript (`noUncheckedIndexedAccess: true`), enforced zero-double-counting invariants with 20 automated Vitest assertions, and replaced a racy budget check with an atomic SQL reservation.
- **Design Sense:** **9/10** — Built a high-contrast, mobile-friendly results screen (`100` Lighthouse Accessibility, `100` Best Practices, `91` Live Mobile Performance) pairing Recharts bar visualizations with an `sr-only` data table and clear conditional CTAs.
- **Problem-Solving:** **9/10** — Diagnosed layered `next/og` Satori failures via `curl --noproxy "*"`, fixed `gemini-3.1-flash-lite` model drift, isolated stale `.next`/port-3000 servers, synced cross-platform `package-lock.json` for CI, and caught live Vercel `dev`-DB and `localhost:3000` OG URL misconfigurations.
- **Product Thinking:** **8/10** — Positioned TokenTrim around Meterline's real commercial wedge—showing honest savings before asking for email, surfacing `>$1,000/mo` leads to a booking CTA, and embedding a shareable OG growth loop—while live user interviews remain to be completed.
