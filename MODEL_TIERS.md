# Model Quality Tiers per Task Type

Every model in TokenTrim is mapped to a deterministic tier (`frontier`, `mid`, `budget`, or `unsupported`) for each of the six supported task types:

- `frontier` — satisfies **"must stay frontier"** (`frontier`), **"good enough is fine"** (`balanced`), and **"cheapest that works"** (`cheapest`).
- `mid` — satisfies **"good enough is fine"** (`balanced`) and **"cheapest that works"** (`cheapest`).
- `budget` — satisfies **"cheapest that works"** (`cheapest`).
- `unsupported` — **disqualified** for that task type (never recommended even under `"cheapest that works"`).

## Provider Lineup Notes (Verified 2026-12-16)

- **DeepSeek has only 2 active models:** Official DeepSeek API docs (`https://api-docs.deepseek.com/quick_start/pricing`) list only **`deepseek-v4-pro`** and **`deepseek-flash`** (legacy V3/R1 models are retired; no third DeepSeek model exists).
- **Together AI Llama flagship:** Meta's **Llama 4 Behemoth** teacher model was shelved/not broadly released for serverless API inference (`https://www.together.ai/pricing`). Consequently, **`Llama 3.1 405B Instruct Turbo`** remains Together AI's largest dense Llama flagship, alongside newer MoE models (**`Llama 4 Maverick`** and **`Llama 4 Scout`**) and **`Llama 3.2 3B`**.

## Public Benchmark & Leaderboard Sources (Checked 2026-12-16)

1. **LMArena (Chatbot Arena) Text / Coding / Agent Leaderboards** — https://arena.ai/leaderboard (overall chat Elo, coding preference, and multi-step agent rankings; GPT-6.3 Astra, Claude Fable 5.2, Gemini 4 Carbon lead frontier tiers).
2. **Artificial Analysis Intelligence & Speed/Price Index** — https://artificialanalysis.ai/leaderboards/models (composite intelligence index: Claude Fable 5.2 ~64.8–65.0, GPT-6.3 Astra ~64, Gemini 4 Carbon ~59.0–60.1).
3. **SWE-bench Verified / Pro & Terminal-Bench** — https://docsbot.ai/models/compare & https://deepmind.google/models/gemini/ (GPT-6.3 Astra ~74.9% SWE-bench Verified, 67.3% Terminal-Bench 4.1; DeepSeek-V4-Pro ~80.6% SWE-bench Verified; Gemini 4 Carbon ~65.2% Terminal-Bench 4.1).
4. **Mistral Large 4, Small 4 & Ministral 3 Docs** — https://mistral.ai/news (Mistral Large 4 achieves 83.9% LiveBench Reasoning and 93% Cybench; Mistral Small 4 achieves ~71.2% GPQA Diamond and ~78% MMLU-Pro; Ministral 3 3B is positioned for edge/simple tasks).
5. **DeepSeek V4 Technical Reports / API Docs** — https://api-docs.deepseek.com/ (DeepSeek-V4-Pro achieves ~90.1% GPQA Diamond, ~87.5% MMLU-Pro, and ~80.6% SWE-bench Verified).
6. **Meta Llama 4 Maverick / Scout Model Cards** — https://huggingface.co/meta-llama (Llama 4 Maverick reaches ~69.8% GPQA Diamond, ~80.5–81.2% MMLU-Pro, ~88% HumanEval).

## Tier Matrix by Task Type

| Model | Chat | Classification / Extraction | Summarisation | Code Generation | RAG / Q&A | Agentic / Multi-step |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **GPT-6.3 Astra** (OpenAI) | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` |
| **GPT-6.2 Sol** (OpenAI) | `mid` | `frontier` | `frontier` | `mid` | `frontier` | `mid` |
| **GPT-6 Luna** (OpenAI) | `budget` | `mid` | `budget` | `budget` | `budget` | `budget` |
| **Claude Fable 5.2** (Anthropic) | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` |
| **Claude Sonnet 5.5** (Anthropic) | `mid` | `frontier` | `frontier` | `mid` | `frontier` | `mid` |
| **Claude Haiku 5.5** (Anthropic) | `budget` | `mid` | `budget` | `budget` | `budget` | `budget` |
| **Gemini 4 Carbon** (Google) | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` |
| **Gemini 4 Hydrogen** (Google) | `mid` | `frontier` | `mid` | `mid` | `mid` | `mid` |
| **Gemini 3.5 Flash-Lite** (Google) | `budget` | `mid` | `budget` | `budget` | `budget` | `budget` |
| **Mistral Large 4** (Mistral) | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` |
| **Mistral Small 4** (Mistral) | `mid` | `frontier` | `mid` | `mid` | `mid` | `budget` |
| **Ministral 3 3B** (Mistral) | `budget` | `budget` | `budget` | `unsupported` | `budget` | `unsupported` |
| **DeepSeek-V4-Pro** (DeepSeek) | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` |
| **DeepSeek-Flash** (DeepSeek) | `mid` | `frontier` | `mid` | `mid` | `mid` | `budget` |
| **Llama 3.1 405B Turbo** (Together) | `mid` | `frontier` | `mid` | `mid` | `mid` | `budget` |
| **Llama 4 Maverick 17B-128E** (Together) | `mid` | `mid` | `mid` | `mid` | `mid` | `budget` |
| **Llama 4 Scout 17B-16E** (Together) | `budget` | `mid` | `budget` | `budget` | `budget` | `budget` |
| **Llama 3.2 3B Turbo** (Together) | `budget` | `budget` | `budget` | `unsupported` | `budget` | `unsupported` |

## Judgment Calls & Engineering Notes

1. **3B-class models (`Ministral 3 3B`, `Llama 3.2 3B`) are `unsupported` for `code_generation` and `agentic`:** Small 3B dense models degrade sharply on multi-file syntax generation and multi-step tool-calling error recovery, and lack qualifying SWE-bench Verified or Terminal-Bench scores. Blocking them ensures `"cheapest that works"` recommends `GPT-6 Luna`, `Claude Haiku 5.5`, or `Llama 4 Scout 17B-16E` instead of broken 3B completions.
2. **Classification / Extraction promotes mid-tier models to `frontier`:** Structured tagging and JSON extraction saturate above 95% accuracy on mid-tier models (`GPT-6.2 Sol`, `Claude Sonnet 5.5`, `Gemini 4 Hydrogen`, `Mistral Small 4`, `DeepSeek-Flash`). Spending $8/$40 per 1M on ticket tagging yields no measurable accuracy gain.
3. **Agentic / Multi-step is strict:** Error rates compound exponentially across tool steps, so only top Terminal-Bench / Agent Arena models (`GPT-6.3 Astra`, `Claude Fable 5.2`, `Gemini 4 Carbon`, `Mistral Large 4`, `DeepSeek-V4-Pro`) hold `frontier`.
4. **Llama 3.1 405B is `mid` on general tasks:** Late-2026 leaderboards place 405B behind GPT-6, Claude 5, Gemini 4, and DeepSeek V4 architectures, while costing $3.50/$3.50 per 1M—more than `Mistral Large 4` or `DeepSeek-V4-Pro`.
