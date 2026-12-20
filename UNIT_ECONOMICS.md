# Unit Economics: TokenTrim & Meterline

## What a converted customer is worth

Assumptions (all illustrative, not Meterline's real numbers):
- **Average customer:** a Series A-B startup routing **$5,000/month** of LLM spend through Meterline after the 20% discount = **$60,000/year revenue** to Meterline.
- **Gross margin:** Meterline buys capacity at about a 32% discount off list and passes 20% to the customer. Per $1 of list price, the customer pays $0.80, Meterline pays $0.68 and keeps $0.12, which is **15% gross margin on revenue**.
- **Gross profit per customer:** $60,000 x 15% = **$9,000/year ($750/month)**.
- **Lifetime:** 24 months on average (about 4% monthly churn). **LTV = $9,000 x 2 = $18,000 gross profit.**

## CAC by channel

| Channel | Monthly cost | Customers/month | CAC | LTV:CAC | Payback |
|---|---|---|---|---|---|
| Organic (Show HN, communities, share-URL loop) | $1,280 (25 hrs x $50 + $30 infra) | ~2 | ~$640 | ~28x | ~0.9 months |
| Gateway shadow audits (outbound) | $2,000 (20 hrs x $100) | ~1 | ~$2,000 | ~9x | ~2.7 months |

Outbound math: 20 audited prospects x 20% book a call = 4 calls x 25% close = 1 customer.

## Funnel needed to be profitable

Assume TokenTrim gets **300 completed reports/month**:
- Report to email captured: **25%** = 75 leads
- Lead to call booked (high-savings users only): **10%** = 7.5 calls
- Call to paying customer: **25%** = **~1.9 customers/month**

That is a **0.625% report-to-customer rate**. Break-even on LTV needs only **1 customer/month** ($18,000 LTV vs $1,280 cost), which is a **0.33% rate**. So the funnel has about 2x headroom before the tool stops paying for itself.

## What must be true for $1M ARR in 18 months

ARR here means revenue. $1,000,000 / $60,000 = **~17 active customers** (about $150k gross profit at 15%).

- With 4% monthly churn, that needs about **20 gross wins** over 18 months, roughly 1.1/month on average.
- At 0.625% report-to-customer, 1.1 wins/month needs about **180 reports/month** on average. The plan must reach about 300/month by month 6 to cover a slow start.
- The share loop must keep adding reports: each public /r/[slug] page needs to bring in roughly 0.3 new reports on average.

The assumptions most likely to be wrong:
1. **Average spend.** If customers route $2,000/month ($24,000/year) instead of $5,000, I need about 42 customers, more than double the wins.
2. **Close rate.** Switching to a gateway needs engineering trust. If calls close at 10% instead of 25%, I need 2.5x the calls, so about 2.5x the reports.
3. **Onboarding.** Swapping an API key must take under 15 minutes, or calls will not close in the same billing cycle.

Biggest risk: the 15% margin and the $5,000 average depend on Meterline's real supplier terms and customer mix. Both are the first things to check in early sales calls.
