# Retrospective

## 1. Hardest Bug

During end-to-end verification of the dynamic Open Graph image route (`/r/[slug]/opengraph-image`), `fetch()` threw `SocketError: other side closed` even though testing `new ImageResponse(...)` directly in Node succeeded and produced a 39 KB PNG.

First, I suspected `fontFamily: "sans-serif"` or CSS layout rules inside Satori. Probing with `curl` revealed two layered causes: first, the Unicode arrow (`→`) inside `opengraph-image.tsx` triggered Satori's runtime dynamic font loader to query `fonts.googleapis.com`, which failed offline inside the sandbox; second, after switching `→` to ASCII `->`, running `curl --noproxy "*"` surfaced Next.js's underlying Satori error: `Expected <div> to have explicit "display: flex" or "display: none" if it has more than one child node`. A badge `<div>` containing `{pct} Spend Reduction` compiled in JSX to two child text nodes without `display: "flex"`. Adding `display: "flex"` and collapsing JSX interpolations into single template strings fixed the route (`200 image/png`, 41,828 bytes). `[TODO: user to replace or add any deployment/Postgres bug hit on Vercel]`

## 2. A Decision Reversed

Originally, I planned to use **Groq** for hosted open-weight Llama models and model prompt caching uniformly across all six providers. While verifying Dec 2026 official pricing pages, I found that Groq moved standard Llama 3.1/3.3 endpoints behind enterprise contact-sales, and **Together AI** (which publishes transparent serverless Llama 4 and Llama 3.x pricing) does not publish a fixed cached-read rate card for serverless Llama. Similarly, re-checking Mistral's official rate card showed cached input pricing listed for `Mistral Large 4` (`$0.07/1M`), not for `Mistral Small 4` or `Ministral 3 3B`.

I reversed both assumptions by switching the hosted Llama provider to **Together AI** with `cacheReadPer1M = null` (`0%` modeled cache savings) and setting `cacheReadPer1M = null` on `Mistral Small 4` and `Ministral 3 3B`. I also reversed an initial choice to let 3B models qualify for every task type, introducing an `"unsupported"` tier so 3B models never qualify for `code_generation` or `agentic` tasks.

## 3. How the Intake Prompt Evolved

Early prompt drafts listed human-readable model names and allowed free-form JSON output. Reviewing edge cases and building unit tests in `src/lib/intake.test.ts` exposed three issues: legacy user phrasing such as `"GPT-4-class models"` risked emitting deprecated IDs outside the Dec 2026 catalog; omitted token counts needed transparent tracking rather than silent defaults; and prompt-injection text or Markdown-fenced JSON (` ```json `) would break naive parsing.

To address these in `src/lib/intake.ts`, `buildIntakeSystemPrompt()` injects exact `MODEL_BY_ID` keys, maps legacy aliases (`"GPT-4"` -> `"gpt-6.3-astra"`), requires an `inferredFields` array so the UI marks guessed values with amber `Inferred` badges before calculation, and instructs the model to normalize non-English input while treating `<untrusted_user_description>` content as untrusted data. `wrapUntrustedUserDescription()` strips spoofed closing tags, and `parseAndValidateIntakeJson()` strips Markdown fences, validates via Zod, and rejects unknown `modelId`s. `[TODO: user to fill — add one input that broke an early live test against your LLM key and how you adjusted it]`

## 4. How AI Coding Tools Were Used, What Wasn't Trusted, and One Time AI Was Wrong

I used **Antigravity** (AI coding assistant) as a pair-programmer to scaffold the Next.js App Router structure, build Tailwind/Recharts components, draft Vitest suites, and search official Dec 2026 provider pricing pages.

I did **not** trust the AI's memory for model names, token prices, caching multipliers, or benchmark tiers—every price in `PRICING_SOURCES.md` and placement in `MODEL_TIERS.md` was verified from fetched web sources (`2026-12-16` and `2026-12-20`), and all cost math was isolated in deterministic TypeScript (`src/lib/cost-engine.ts`) with zero LLM involvement.

**Mistakes caught during audit:** On review, I caught and fixed four issues in the AI-generated code: (1) `gemini-4-carbon` and `gemini-4-hydrogen` had a 1.25x cache write surcharge despite Google documenting implicit-only caching; (2) 3B models qualified for `code_generation` and `agentic` under `"cheapest"`; (3) the daily spend cap used a non-atomic read-then-write instead of `UPDATE ... WHERE spent_usd + $2 <= $3`; and (4) `Mistral Small 4` and `Ministral 3 3B` initially carried extrapolated cache prices absent from Mistral's official table. `[TODO: user to add anything personal you caught]`

## 5. Self-Ratings (1–10, One Sentence Each)

- **Discipline:** `[TODO: user to fill — X/10]` Maintained clean separation between deterministic calculation code, Zod boundary validation, and documentation constraints while logging every audit fix and refusing to fabricate interviews, commit dates, or unverified pricing numbers.
- **Code Quality:** `[TODO: user to fill — X/10]` Kept the cost engine completely free of side effects in strict TypeScript (`noUncheckedIndexedAccess: true`), enforced zero-double-counting invariants with 20 automated Vitest assertions, and replaced a racy budget check with an atomic SQL reservation.
- **Design Sense:** `[TODO: user to fill — X/10]` Built a high-contrast, mobile-friendly results screen (`100` Lighthouse Accessibility, `100` Best Practices) pairing Recharts bar visualizations with an `sr-only` data table and crisp conditional CTAs for both high-savings and lean stacks.
- **Problem-Solving:** `[TODO: user to fill — X/10]` Diagnosed layered `next/og` Satori failures via `curl --noproxy "*"` and cut landing page First Load JS from `230 kB` to `114 kB` by lazy-loading Recharts and deferring non-critical client fetches.
- **Product Thinking:** `[TODO: user to fill — X/10]` Positioned TokenTrim around Meterline's real commercial wedge—showing honest savings before asking for email, surfacing `>$1,000/mo` leads to a booking CTA, and embedding a shareable OG growth loop.
