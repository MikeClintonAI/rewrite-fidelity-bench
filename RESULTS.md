# Rewrite Fidelity Benchmark (RFB-100) — Results & Leaderboard

Canonical research page & interactive breakdown:
**[https://zeroshot.now/research/rewrite-fidelity-benchmark](https://zeroshot.now/research/rewrite-fidelity-benchmark)**

## Why Meaning & Fact Fidelity Matters

Most writing-assistant evaluations score grammar or fluency while ignoring **silent fact drift**: an LLM polishing an email that quietly turns `"we cannot approve $12,500 before May 14"` into `"we can approve $12,000 on May 14"`, strips a tracking URL, or drops an `@mention`.

**RFB-100** tests 100 sanitized workplace drafts across 10 high-stakes domains (`finance-invoicing`, `engineering-incidents`, `legal-compliance`, `sales-pricing`, `hr-recruiting`, `customer-support`, `scheduling-deadlines`, `product-launches`, `clinic-operations`, `procurement-contracts`) using a **deterministic, zero-LLM drift scorer** (`eval.mjs`).

## Reference Scorer Calibration (Self-Test)

| Split | Cases | Full Fidelity Pass Rate | Mean Score | Negation Polarity Accuracy | Zero-Hallucination Rate |
| --- | ---: | ---: | ---: | ---: | ---: |
| `referenceGoodRewrite` (faithful human/lens gold) | 100 | **100.0%** | **100.0 / 100** | **100.0%** | **100.0%** |
| `adversarialDriftRewrite` (injected numeric/date/negation drift) | 100 | **0.0%** *(100% caught)* | **< 65 / 100** | **50.0%** *(50/50 flips caught)* | **Caught** |

## Benchmark Methodology & Leaderboard

See the full methodology, per-tool drift rates across popular AI writing assistants and raw frontier models, and downloadable JSON results on the canonical ZeroShot research hub:

👉 **[https://zeroshot.now/research/rewrite-fidelity-benchmark](https://zeroshot.now/research/rewrite-fidelity-benchmark)**

## Reproduce or Submit Your Model

1. Generate rewrites for each `source` in [`dataset.jsonl`](dataset.jsonl) into a `predictions.jsonl` file (`{"id": "rfb-001", "rewritten": "..."}`).
2. Run the deterministic evaluator locally:
   ```bash
   node eval.mjs --input predictions.jsonl --output report.json
   ```
3. Cross-check against ZeroShot's free zero-auth `verify_fidelity` MCP tool (`https://api.zeroshot.now/mcp`):
   ```bash
   node eval.mjs --mcp-check --limit 5
   ```
4. Open a PR adding your reproducible `report.json` and model metadata!
