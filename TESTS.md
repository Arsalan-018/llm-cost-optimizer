# Automated Tests

All automated tests run via **Vitest** and are executed automatically in GitHub Actions (`.github/workflows/ci.yml`) on every push to `main`.

## How to Run

```bash
npm test
```

For watch mode during local development:

```bash
npm run test:watch
```

## Test Inventory

### Cost Engine & Pricing Catalog — `tests/cost-engine.test.ts` (11 tests)

| # | Test Name | What It Covers |
| :--- | :--- | :--- |
| 1 | `supports all 6 required providers with flagship, mid-tier, and smallest models` | Verifies OpenAI, Anthropic, Google, Mistral, DeepSeek, and Together AI (Llama) each ship at least flagship, mid-tier, and smallest models. |
| 2 | `includes official pricing URL and ISO check date on every model` | Ensures every model entry traces to an HTTPS official pricing source and valid `YYYY-MM-DD` checked date. |
| 3 | `calculates exact baseline monthly spend from published per-1M rates` | Verifies baseline monthly cost math on Claude Opus 5.5 (`100k reqs`, `2,000 in`, `500 out` = `$1,800.00`). |
| 4 | `applies prompt caching only when repeated prefix meets provider minimum tokens` | Confirms caching yields `$0` below minimum prefix threshold (1,024 tokens for OpenAI) and exact 90%-hit / 10%-write savings above it. |
| 5 | `never double-counts levers: individual lever savings reconcile exactly to total savings` | Proves zero double-counting across a multi-line workload: `downgrade + caching + batch + routing + committed_capacity === current - finalOptimised`. |
| 6 | `skips prompt caching on recommended replacement models that lack caching support` | Proves caching stays `$0` when downgrading to a model without prompt caching (`Llama 3.2 3B`). |
| 7 | `picks a slightly higher list-price model when its prompt caching makes net cost cheaper (without double-counting)` | Proves caching selects `GPT-6 Luna` over uncached `Llama 3.2 3B` on 80% repeated prefixes while crediting only Luna's caching savings (`<$20`), never Astra's (`>$1,000`). |
| 8 | `applies Meterline's flat 20% committed capacity discount only on post-optimization spend` | Verifies Meterline's flat 20% discount stacks strictly on top of post-self-serve spend, never on pre-optimization list spend. |
| 9 | `skips batch discount on DeepSeek models where no separate Batch API exists` | Confirms batch savings remain `$0` when a provider uses off-peak scheduling instead of a Batch API. |
| 10 | `classifies high-value (>$1,000/mo) and already-efficient (<$50/mo) savings bands honestly` | Verifies band classification thresholds driving the Meterline CTA and honest low-savings messaging. |
| 11 | `handles zero or negative/NaN numeric inputs gracefully without producing negative costs` | Confirms malformed/negative numeric inputs clamp cleanly with finite, non-negative outputs. |

### Planned for Day 2 — `tests/intake-schema.test.ts`
- Structured LLM JSON output validation against Zod schema.
- Malformed/hallucinated LLM output rejection and graceful manual-form fallback.
- `inferredFields` preservation and input-length boundary enforcement.
