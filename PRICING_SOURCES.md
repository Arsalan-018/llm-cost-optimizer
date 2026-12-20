# Pricing Sources

Every token price, prompt-caching rate, and batch discount used in TokenTrim's deterministic cost engine (`src/lib/models.ts`) traces to an official provider pricing page verified on **2026-12-20**.

> **Conservative caching assumption:** Where providers support prompt caching, TokenTrim models a **90% steady-state cache hit rate** and **10% cache write/refresh rate** (not 100% hits), and applies caching only when the repeated prefix exceeds the provider's minimum token threshold.

## OpenAI
- GPT-6.2 Astra (`gpt-6.2-astra`): input $8.00 / output $40.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-20
- Prompt caching (GPT-6.2 Astra): write $8.00 / read $0.40 per 1M tokens (min 1,024 tokens) — https://openai.com/api/pricing/ — checked 2026-12-20
- GPT-6.2 Sol (`gpt-6.2-sol`): input $2.00 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-20
- Prompt caching (GPT-6.2 Sol): write $2.00 / read $0.10 per 1M tokens (min 1,024 tokens) — https://openai.com/api/pricing/ — checked 2026-12-20
- GPT-6 Luna (`gpt-6-luna`): input $0.10 / output $0.50 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-20
- Prompt caching (GPT-6 Luna): write $0.10 / read $0.01 per 1M tokens (min 1,024 tokens) — https://openai.com/api/pricing/ — checked 2026-12-20
- Batch API: 50% off standard rates for 24-hour turnaround — https://openai.com/api/pricing/ — checked 2026-12-20

## Anthropic
- Claude Opus 5.5 (`claude-opus-5-5`): input $4.00 / output $20.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-20
- Prompt caching (Claude Opus 5.5): write $5.00 (5-min TTL, 1.25×) / read $0.20 (0.05×) per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-20
- Claude Sonnet 5.5 (`claude-sonnet-5-5`): input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-20
- Prompt caching (Claude Sonnet 5.5): write $2.50 (5-min TTL, 1.25×) / read $0.10 (0.05×) per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-20
- Claude Haiku 5.5 (`claude-haiku-5-5`, ≤100K context): input $0.10 / output $0.50 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-20
- Prompt caching (Claude Haiku 5.5): write $0.125 (5-min TTL, 1.25×) / read $0.01 (0.10×) per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-20
- Message Batches API: 50% off standard token and cache charges — https://docs.anthropic.com/en/docs/build-with-claude/batch-processing — checked 2026-12-20

## Google Gemini
- Gemini 4 Carbon (`gemini-4-carbon`): input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Prompt caching (Gemini 4 Carbon): write $5.00 (1.25×) / read $0.20 (0.05×) per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Gemini Helium (`gemini-helium`): input $1.50 / output $7.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Prompt caching (Gemini Helium): write $1.875 (1.25×) / read $0.075 (0.05×) per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`): input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Prompt caching (Gemini 3.5 Flash-Lite): write $0.30 / read $0.015 (0.05×) per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Batch API: 50% off standard input and output tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20

## Mistral
- Mistral Large 4 (`mistral-large-4`): input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-20
- Prompt caching (Mistral Large 4): write $0.70 / read $0.07 per 1M tokens (64-token blocks) — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-20
- Mistral 5 Flash (`mistral-5-flash`): input $0.21 / output $0.60 per 1M tokens — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-20
- Prompt caching (Mistral 5 Flash): write $0.21 / read $0.025 per 1M tokens (64-token blocks) — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-20
- Ministral 3 3B (`ministral-3-3b`): input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-20
- Batch API: 50% off standard synchronous pricing — https://docs.mistral.ai/capabilities/batch/ — checked 2026-12-20

## DeepSeek
- DeepSeek V4 Pro (`deepseek-v4-pro`, Peak): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- Prompt caching (DeepSeek V4 Pro, Peak): write $1.32 / read $0.044 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- DeepSeek Flash (`deepseek-flash`, Peak): input $0.30 / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- Prompt caching (DeepSeek Flash, Peak): write $0.30 / read $0.006 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- DeepSeek Flash (`deepseek-flash`, Off-Peak): input $0.15 / output $0.60 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- Prompt caching (DeepSeek Flash, Off-Peak): write $0.15 / read $0.003 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- Note: Legacy `deepseek-chat` and `deepseek-reasoner` endpoints were retired. DeepSeek offers no separate Batch API; off-peak UTC scheduling (all hours outside 01:00–04:00 and 06:00–10:00 UTC weekdays) provides a 50% discount instead.

## Meta Llama (Hosted on Together AI)
- Llama 3.1 405B Instruct (`meta-llama/Meta-Llama-3.1-405B-Instruct-Turbo`): input $3.50 / output $3.50 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-20
- Llama 3.3 70B Instruct (`meta-llama/Llama-3.3-70B-Instruct-Turbo`): input $1.04 / output $1.04 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-20
- Llama 3.2 3B Instruct (`meta-llama/Llama-3.2-3B-Instruct-Turbo`): input $0.06 / output $0.06 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-20
- Batch inference: up to 50% off eligible serverless batch workloads — https://www.together.ai/pricing — checked 2026-12-20
- Note: Serverless prompt caching discounts are not published for these Llama endpoints, so TokenTrim conservatively sets caching savings to $0.
