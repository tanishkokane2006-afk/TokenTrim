# Product Metrics — TokenTrim by Meterline

## North Star Metric

**Weekly Qualified Savings Reports Generated (`>$500/month` identified savings with email or share link created)**

Why not DAU? An LLM cost optimizer is an episodic workflow—engineering leaders audit their stack once a quarter or before a fundraise, not every morning. Measuring DAU would reward vanity tire-kicking instead of real pipeline. Tracking **Qualified Reports (`>$500/mo` savings + saved/shared)** directly captures whether TokenTrim is finding meaningful, actionable waste for buyers large enough to adopt Meterline's routing gateway and 20% committed capacity.

## 3 Input Metrics That Drive the North Star

1. **Calculator Completion Rate (`%` of landing visitors who run `Calculate LLM Savings`):** Measures friction in the plain-English intake and manual workload builder.
2. **Post-Results Lead Capture Rate (`%` of computed reports where the visitor enters an email to save/share):** Measures trust in our deterministic math and appeal of the shareable `/r/[slug]` link.
3. **Share-Link Viral Coefficient (`new calculator runs originating from /r/[slug]` / `total shared reports`):** Measures whether the public OG card and `"Check your own stack"` CTA actually close the growth loop.

## What to Instrument First (Day-1 Analytics Events)

1. `intake_submitted` & `intake_fallback_triggered` (tracks whether AI parsing succeeds, times out, or hits the $2/day app spend cap).
2. `report_calculated` with properties: `line_count`, `baseline_monthly_usd`, `savings_monthly_usd`, `savings_bucket` (`<50`, `50-1000`, `>1000`).
3. `lead_captured` with properties: `has_company`, `spend_band`, `notify_price_drops`.
4. `public_report_viewed` & `public_cta_clicked` on `/r/[slug]` (tracks the growth loop).

## Pivot / Change-Direction Threshold

If after **200 completed `report_calculated` sessions**, **Post-Results Lead Capture Rate is below 8%** OR **fewer than 3% of `>$1,000/mo` savings reports click `"Book a 15-min Meterline call"`**, I would change direction: either visitors distrust the model-tier recommendations (requiring side-by-side eval benchmarks per task) or they want a one-click live API-log analyzer (CSV / OpenAI usage export import) rather than typing workload estimates manually.
