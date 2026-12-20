# Pricing Sources

All prices below are per **1 million (1M) tokens** in USD on standard pay-as-you-go tiers unless noted otherwise, re-verified via web retrieval on **2026-12-20**.

## OpenAI

- GPT-6.3 Astra (`gpt-6.3-astra`, Flagship, <=272K context): input $8.00 / output $40.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-20
- Prompt caching (GPT-6.3 Astra): write $10.00 / read $0.40 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-20
- GPT-6.2 Sol (`gpt-6.2-sol`, Mid-tier, <=272K context): input $2.00 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-20
- Prompt caching (GPT-6.2 Sol): write $2.50 / read $0.10 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-20
- GPT-6 Luna (`gpt-6-luna`, Smallest, <=272K context): input $0.10 / output $0.50 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-20
- Prompt caching (GPT-6 Luna): write $0.125 / read $0.01 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-20
- Batch discount: 50% off standard input, cached input, and output rates for 24h asynchronous Batch API jobs — https://openai.com/api/pricing/ — checked 2026-12-20

## Anthropic

- Claude Fable 5.2 (`claude-fable-5-2`, Flagship): input $8.00 / output $40.00 per 1M tokens — https://claude.com/pricing — checked 2026-12-20
- Prompt caching (Claude Fable 5.2, 5m TTL): write $10.00 (1.25x) / read $0.20 (0.025x) per 1M tokens — https://claude.com/pricing — checked 2026-12-20
- Claude Sonnet 5.5 (`claude-sonnet-5-5`, Mid-tier): input $2.00 / output $10.00 per 1M tokens — https://claude.com/pricing — checked 2026-12-20
- Prompt caching (Claude Sonnet 5.5, 5m TTL): write $2.50 (1.25x) / read $0.10 (0.05x) per 1M tokens — https://claude.com/pricing — checked 2026-12-20
- Claude Haiku 5.5 (`claude-haiku-5-5`, Smallest, <=100K context): input $0.10 / output $0.50 per 1M tokens — https://claude.com/pricing — checked 2026-12-20
- Prompt caching (Claude Haiku 5.5, 5m TTL): write $0.125 (1.25x) / read $0.01 per 1M tokens — https://claude.com/pricing — checked 2026-12-20
- Batch discount: 50% off standard token rates via Message Batches API (24h window) — https://claude.com/pricing — checked 2026-12-20

## Google Gemini

- Gemini 4 Carbon (`gemini-4-carbon`, Flagship): input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Prompt caching (Gemini 4 Carbon, implicit caching only): write $4.00 (no write surcharge) / read $0.20 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Gemini 4 Hydrogen (`gemini-4-hydrogen`, Mid-tier): input $1.50 / output $7.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Prompt caching (Gemini 4 Hydrogen, implicit caching only): write $1.50 (no write surcharge) / read $0.075 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`, Smallest): input $0.25 / output $1.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Prompt caching (Gemini 3.5 Flash-Lite): write $0.25 / read $0.025 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Batch discount: 50% off standard token rates via Gemini Batch API — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20

## Mistral

- Mistral Large 4 (`mistral-large-4`, Flagship): input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-20
- Prompt caching (Mistral Large 4): write $0.70 / read $0.07 per 1M tokens — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-20
- Mistral Small 4 (`mistral-small-4`, Mid-tier): input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-20
- Prompt caching (Mistral Small 4): not listed on official pricing table (conservatively modeled as 0% savings) — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-20
- Ministral 3 3B (`ministral-3-3b`, Smallest): input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-20
- Prompt caching (Ministral 3 3B): not listed on official pricing table (conservatively modeled as 0% savings) — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-20
- Batch discount: 50% off standard rates via La Plateforme Batch API — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-20

## DeepSeek

- DeepSeek-V4-Pro (`deepseek-v4-pro`, Flagship): input $1.32 (peak) / output $3.96 (peak) per 1M tokens; off-peak $0.66 input / $1.98 output — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- Prompt caching (DeepSeek-V4-Pro): write $1.32 (zero write fee) / read $0.044 (peak) or $0.022 (off-peak) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- DeepSeek-Flash (`deepseek-flash`, Mid-tier/Fast): input $0.30 (peak) / output $1.20 (peak) per 1M tokens; off-peak $0.15 input / $0.60 output — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- Prompt caching (DeepSeek-Flash): write $0.30 (zero write fee) / read $0.006 (peak) or $0.003 (off-peak) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- Batch discount: DeepSeek offers no separate 24h Batch SKU and instead provides a flat 50% off-peak discount outside 01:00–04:00 and 06:00–10:00 UTC Mon–Fri; only 2 active first-party models exist (no third model on official docs) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20

## Together AI (Hosted Open-Weight Llama)

*(Groq moved Llama 3.1/3.3 endpoints to enterprise contact-sales; Together AI maintains public serverless pricing. Meta shelved Llama 4 Behemoth prior to broad serverless release, so Llama 3.1 405B remains Together's largest dense Llama flagship while Llama 4 Maverick/Scout represent newer MoE tiers.)*

- Llama 3.1 405B Instruct Turbo (`meta-llama/Meta-Llama-3.1-405B-Instruct-Turbo`, Flagship): input $3.50 / output $3.50 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-20
- Llama 4 Maverick 17B-128E FP8 (`meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8`, Mid-tier): input $0.27 / output $0.85 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-20
- Llama 4 Scout 17B-16E (`meta-llama/Llama-4-Scout-17B-16E-Instruct`, Efficient): input $0.18 / output $0.59 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-20
- Llama 3.2 3B Instruct Turbo (`meta-llama/Llama-3.2-3B-Instruct-Turbo`, Smallest): input $0.06 / output $0.06 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-20
- Prompt caching (Together AI Llama serverless): no fixed per-1M cached-read rate card is published for serverless Llama models (conservatively modeled as 0% savings) — https://www.together.ai/pricing — checked 2026-12-20
- Batch discount: up to 50% off serverless rates via Together Batch API — https://www.together.ai/pricing — checked 2026-12-20
