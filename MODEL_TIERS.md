# Model Quality Tiers

TokenTrim classifies every model into one of three quality tiers **per task type** — `frontier`, `strong`, or `budget`. A model may be `frontier` for simple classification/extraction while only `strong` for multi-step agentic workflows.

## Primary Benchmark & Documentation Sources
- **LiveBench 2.0** (contamination-free reasoning, coding, research, instruction following): https://livebench.ai/
- **SWE-bench Verified** (real-world repository bug fixing and coding agents): https://www.swebench.com/
- **LMSYS / LMArena** (blind human preference Elo across chat and coding): https://lmarena.ai/
- **Provider official model docs:**
  - OpenAI: https://openai.com/api/pricing/
  - Anthropic: https://www.anthropic.com/pricing
  - Google Gemini: https://ai.google.dev/gemini-api/docs/pricing
  - Mistral: https://docs.mistral.ai/getting-started/models/models_overview/
  - DeepSeek: https://api-docs.deepseek.com/quick_start/pricing
  - Together AI (Meta Llama): https://www.together.ai/pricing

## Quality Tier Matrix by Task Type

| Model | Provider | Chat | Classification | Summarisation | Code Gen | RAG / Q&A | Agentic |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| GPT-6.2 Astra | OpenAI | frontier | frontier | frontier | frontier | frontier | frontier |
| GPT-6.2 Sol | OpenAI | strong | frontier | strong | strong | strong | strong |
| GPT-6 Luna | OpenAI | budget | strong | budget | budget | budget | budget |
| Claude Opus 5.5 | Anthropic | frontier | frontier | frontier | frontier | frontier | frontier |
| Claude Sonnet 5.5 | Anthropic | strong | frontier | strong | strong | strong | strong |
| Claude Haiku 5.5 | Anthropic | budget | strong | budget | budget | budget | budget |
| Gemini 4 Carbon | Google | frontier | frontier | frontier | frontier | frontier | frontier |
| Gemini Helium | Google | strong | frontier | strong | strong | frontier | strong |
| Gemini 3.5 Flash-Lite | Google | budget | strong | budget | budget | budget | budget |
| Mistral Large 4 | Mistral | strong | frontier | frontier | strong | strong | strong |
| Mistral 5 Flash | Mistral | strong | strong | strong | budget | strong | budget |
| Ministral 3 (3B) | Mistral | budget | budget | budget | budget | budget | budget |
| DeepSeek V4 Pro (Peak) | DeepSeek | strong | frontier | frontier | frontier | strong | strong |
| DeepSeek Flash (Peak) | DeepSeek | strong | strong | strong | strong | strong | budget |
| DeepSeek Flash (Off-Peak) | DeepSeek | budget | strong | strong | budget | budget | budget |
| Llama 3.1 405B Instruct | Together AI | strong | strong | strong | strong | strong | strong |
| Llama 3.3 70B Instruct | Together AI | strong | strong | strong | budget | strong | budget |
| Llama 3.2 3B Instruct | Together AI | budget | budget | budget | budget | budget | budget |

## Notes Where Engineering Judgment Was Applied
1. **DeepSeek's two-endpoint lineup:** DeepSeek retired separate legacy names (`deepseek-chat`, `deepseek-reasoner`) and now ships `deepseek-v4-pro` and `deepseek-flash` with 2× peak vs. off-peak pricing. We represent `deepseek-flash` twice (Peak and Off-Peak) so teams with flexible async schedules can see realistic off-peak economics without conflating it with a Batch API. For Peak `deepseek-v4-pro`, we rated `code_generation`, `summarisation`, and `classification` as `frontier` while keeping `chat` and `agentic` conservative at `strong` due to occasional tool-calling inconsistency compared to Claude Opus 5.5 and GPT-6.2 Astra on SWE-bench/LiveBench.
2. **Long-context RAG (`Gemini Helium`):** Even though Helium is Google's mid-tier model, its native 1M-token context window and strong LiveBench research scores led us to place it at `frontier` for `rag_qa` while holding it at `strong` for `code_generation` and `agentic`.
3. **Classification/extraction compression:** Modern compact models (`GPT-6 Luna`, `Claude Haiku 5.5`, `Gemini 3.5 Flash-Lite`, `DeepSeek Flash`) follow JSON schemas reliably enough to earn `strong` on `classification` even when rated `budget` on open-ended tasks. Conversely, ultra-small 3B models (`Ministral 3 3B`, `Llama 3.2 3B`) remain `budget` across all tasks because edge-case sarcasm or nested schemas still cause errors.
4. **Open-weight Llama tiers:** We placed `Llama 3.1 405B` at `strong` rather than `frontier` because the current 2026 frontier (Astra, Opus 5.5, Carbon) has pulled ahead on LiveBench 2.0 and SWE-bench Verified. Teams requiring self-hosting or open weights still benefit from choosing it explicitly.
5. **Conservative downgrade policy:** When a user selects `must_stay_frontier`, TokenTrim refuses to recommend any model outside the `frontier` column — even if a `strong` model is 5× cheaper — because silent quality regressions break user trust far faster than missing an extra 10% in theoretical savings.
