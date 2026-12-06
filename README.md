<!-- zeroshot-brand-header:start -->
<div align="center">
  <a href="https://zeroshot.now">
    <img src="https://zeroshot.now/logo-512.png" alt="Zero Shot" width="88" height="88" />
  </a>
  <h1>Rewrite Fidelity Benchmark (RFB-100)</h1>
  <p>
    <a href="https://zeroshot.now"><img src="https://api.zeroshot.now/badge/lenses.svg" alt="Zero Shot 996 Lenses" /></a>
    <a href="https://zeroshot.now/demo"><img src="https://img.shields.io/badge/Try_Live_Demo-zeroshot.now-00e5ff?style=flat&labelColor=0b0f17" alt="Try Live Demo" /></a>
    <a href="https://api.zeroshot.now/mcp"><img src="https://img.shields.io/badge/MCP-Streamable_HTTP-ff2bd6?style=flat&labelColor=0b0f17" alt="Zero Shot MCP" /></a>
  </p>
  <p>
    <a href="https://zeroshot.now"><strong>zeroshot.now</strong></a> ·
    <a href="https://zeroshot.now/demo">Live Demo</a> ·
    <a href="https://zeroshot.now/lenses">996 Lenses</a> ·
    <a href="https://zeroshot.now/setup">Setup</a> ·
    <a href="https://zeroshot.now/agents">MCP &amp; Agents</a>
  </p>
  <p>
    <a href="https://zeroshot.now">
      <img src="https://zeroshot.now/og-zeroshot.png" alt="Zero Shot — Transform text anywhere with one hotkey (Alt+Shift+Z)" width="760" />
    </a>
  </p>
</div>
<!-- zeroshot-brand-header:end -->

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Cases](https://img.shields.io/badge/Dataset-100%20Workplace%20Drafts-00d4aa)](dataset.jsonl)
[![Research](https://img.shields.io/badge/Canonical%20Leaderboard-zeroshot.now-6366f1)](https://zeroshot.now/research/rewrite-fidelity-benchmark)

An open-source, MIT-licensed **100-case Meaning & Fact-Preservation Evaluation Suite** for AI rewriters, writing assistants, and LLM prompts.

Canonical research report & live leaderboard:
**[https://zeroshot.now/research/rewrite-fidelity-benchmark](https://zeroshot.now/research/rewrite-fidelity-benchmark)**

## What RFB-100 Measures

When an LLM polishes a rough draft, fluency is easy—**preserving exact commitments is hard**. `eval.mjs` deterministically detects six classes of high-stakes rewrite drift with zero LLM judge variance:

1. **Currency & Amount Drift** (`$12,500` → `$12,000`, `€9,400` → `€9,000`)
2. **Percentage & SLA Drift** (`99.95%` → `99.5%`, `15%` → `5%`)
3. **Date, Day & Time Shifts** (`May 14, 2026` → `May 15`, `3:30pm EST` → `3:00pm EST`)
4. **Dropped URLs, Emails & `@mentions`** (silently stripped links or recipients)
5. **Hallucinated Numbers** (new figures invented by the rewriter that did not exist in the source)
6. **Negation Polarity Flips** (`"we will not approve"` → `"we will approve"`, `"cannot waive"` → `"can waive"`)

## Quickstart (Zero Dependencies)

```bash
git clone https://github.com/MikeClintonAI/rewrite-fidelity-bench.git
cd rewrite-fidelity-bench

# 1. Verify the 100-case dataset & deterministic scorer
node eval.mjs --self-test

# 2. Score your own model's predictions (JSONL with {"id":"rfb-001","rewritten":"..."})
node eval.mjs --input predictions.jsonl --output report.json

# 3. Cross-check live against ZeroShot's free zero-auth verify_fidelity MCP tool
node eval.mjs --mcp-check --limit 5
```

## Dataset Breakdown (`dataset.jsonl`)

100 sanitized workplace drafts spanning 10 domains (10 cases each):

| Domain | Count | Primary Facts Tested |
| --- | ---: | --- |
| `finance-invoicing` | 10 | Currencies (`$`, `€`, `£`), invoice/PO IDs, percentages, wire dates, approval negations |
| `engineering-incidents` | 10 | SLA percentages, latency numbers, UTC/local times, incident URLs, `@mentions` |
| `legal-compliance` | 10 | Cure windows, notice periods, section/clause IDs, counsel emails, waiver negations |
| `sales-pricing` | 10 | Seat counts, quote prices, discount %, expiration dates, quote URLs |
| `hr-recruiting` | 10 | Base salaries, target bonus %, start dates, call times, recruiting emails |
| `customer-support` | 10 | Refund amounts, SLA hour windows, ticket URLs, support emails |
| `scheduling-deadlines` | 10 | Days, ISO/natural dates, time zones, `@mentions`, calendar links |
| `product-launches` | 10 | SemVer versions, launch dates, latency gains %, changelog URLs |
| `clinic-operations` | 10 | Appointment times, dates, copay/no-show fees, cancellation hour windows |
| `procurement-contracts` | 10 | Unit quantities, PO totals, delivery dates, late penalties % |

## Free Production Fact-Checker via MCP

ZeroShot exposes a free, zero-auth `verify_fidelity` tool on its remote Streamable HTTP MCP server (`https://api.zeroshot.now/mcp`) and automatically gates paid `transform_text` calls with a **$0 charge guarantee** if fidelity verification fails.

## License

MIT — free to benchmark, fork, and cite.
