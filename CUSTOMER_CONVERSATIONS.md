# Customer Conversations

> **Simulated personas, not real interviews.** The three entries below are
> illustrative composites based on common LLM-cost patterns. They are not
> real people, and the quotes and figures are invented examples.

## Person 1: Solo developer building an AI support bot 

**Context:** A freelancer runs a customer-support chatbot for two small clients
on a flagship model. Illustrative spend: about $400/month.

**What they might say:** "I picked the biggest model at the start and never
revisited it. Most questions are simple FAQs, but I pay flagship prices for
every one."

**Pain points:** No idea how much of the bill comes from the long system prompt
that is re-sent on every request. Switching models feels risky without a
quality check.

**Reaction to TokenTrim:** Would value seeing prompt caching savings and a
cheaper-model suggestion side by side, with the assumptions shown. Wants to
know the numbers are estimates.

**What this suggests for the product:** Show assumptions clearly, keep the
input form short, and explain the repeated-prefix field in plain language.

## Person 2: Startup CTO with a nightly batch pipeline 

**Context:** A 12-person startup tags about 200k support tickets each night.
Illustrative spend: about $2,500/month.

**What they might say:** "The nightly job doesn't need an instant answer, but
we run it like it does. I suspect batch pricing would cut this a lot."

**Pain points:** Cost forecasts are rough guesses. Finance asks for a monthly
number and engineering only has last month's invoice.

**Reaction to TokenTrim:** Would use it to justify moving the job to batch
processing, and would share the report link with finance. Cares that private
company details stay out of shared links.

**What this suggests for the product:** The share page should hide personal
and company data, and the "can wait 24h" field matters for batch savings.

## Person 3: Engineering manager at a mid-size SaaS team 

**Context:** Several teams use different providers for coding help, summaries
and search. Illustrative spend: about $8,000/month across tools.

**What they might say:** "Nobody owns the total. Each team picked its own model
and we only see one combined invoice."

**Pain points:** No per-workload view, and nobody checks whether a smaller model
would do. Wants a spend ceiling before costs surprise them.

**Reaction to TokenTrim:** Would run each workload as a separate line and
compare providers. Would want exports and a daily cap on any AI-assisted step.

**What this suggests for the product:** Multi-line workloads, provider comparison
and the spend cap are the right features to highlight.