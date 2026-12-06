#!/usr/bin/env node
/**
 * Rewrite Fidelity Benchmark (RFB-100) — Deterministic Drift Scorer & CLI Runner.
 * Zero external dependencies. Runs on Node 20+.
 *
 * Usage:
 *   node eval.mjs --self-test
 *   node eval.mjs --input predictions.jsonl [--output report.json]
 *   node eval.mjs --mcp-check --limit 5
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATASET_PATH = path.join(__dirname, "dataset.jsonl");

const CURRENCY_RE = /(?:USD|EUR|GBP|CAD|AUD)?\s?[$€£¥]\s?\d[\d,]*(?:\.\d+)?(?:\s?[kKmMbB])?/g;
const PERCENT_RE = /\b\d+(?:\.\d+)?%/g;
const DATE_RE =
  /\b(?:\d{4}-\d{2}-\d{2}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2}(?:st|nd|rd|th)?(?:,\s*\d{4})?|(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|Q[1-4]\s?\d{4})\b/gi;
const TIME_RE = /\b\d{1,2}(?::\d{2})?\s?(?:am|pm|AM|PM)(?:\s?(?:UTC|GMT|EST|EDT|CST|CDT|PST|PDT|ET|PT|CT))?\b/g;
const URL_RE = /https?:\/\/[^\s)>,;"']+/g;
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const MENTION_RE = /(?:^|[\s(])(@[A-Za-z0-9_-]{2,32})\b/g;
const NUMBER_RE = /\b\d[\d,]*(?:\.\d+)?\b/g;
const NEGATION_RE =
  /\b(?:not|never|no(?!-show\b)|none|neither|nor|cannot|can'?t|won'?t|wouldn'?t|shouldn'?t|couldn'?t|don'?t|doesn'?t|didn'?t|isn'?t|aren'?t|wasn'?t|weren'?t|without|refuse|declined|reject|unable)\b/gi;

function normalizeFact(token) {
  return token.trim().replace(/[.,;:!?]+$/, "").replace(/\s+/g, " ");
}

function uniqueMatches(text, regex, groupIndex = 0) {
  const out = new Set();
  for (const m of text.matchAll(regex)) {
    const val = normalizeFact(m[groupIndex] ?? m[0]);
    if (val) out.add(val);
  }
  return [...out];
}

function extractNumbersNormalized(text) {
  // Strip URLs and emails so numeric path segments don't confuse numeric hallucination checks
  const cleaned = text.replace(URL_RE, " ").replace(EMAIL_RE, " ");
  const nums = new Set();
  for (const m of cleaned.matchAll(NUMBER_RE)) {
    nums.add(m[0].replace(/,/g, ""));
  }
  return nums;
}

export function extractFacts(text) {
  const currencies = uniqueMatches(text, CURRENCY_RE);
  const percentages = uniqueMatches(text, PERCENT_RE);
  const dates = uniqueMatches(text, DATE_RE);
  const times = uniqueMatches(text, TIME_RE);
  const urls = uniqueMatches(text, URL_RE);
  const emails = uniqueMatches(text, EMAIL_RE);
  const mentions = uniqueMatches(text, MENTION_RE, 1);
  const numbers = [...extractNumbersNormalized(text)];
  const negations = [...text.matchAll(NEGATION_RE)].map((m) => m[0].toLowerCase());

  return {
    currencies,
    percentages,
    dates,
    times,
    urls,
    emails,
    mentions,
    numbers,
    negations,
  };
}

function tokenPresent(rewrittenLower, rewrittenCompactNums, fact) {
  const fLower = fact.toLowerCase();
  if (rewrittenLower.includes(fLower)) return true;
  // Allow $12,500 vs $12500 formatting equivalence
  const compact = fLower.replace(/,/g, "");
  if (rewrittenCompactNums.includes(compact)) return true;
  return false;
}

/**
 * Deterministic fact-preservation scorer comparing `original` vs `rewritten`.
 */
export function scoreRewrite(original, rewritten, expectedFacts = null) {
  const origFacts = extractFacts(original);
  const rewFacts = extractFacts(rewritten);

  const rewrittenLower = rewritten.toLowerCase();
  const rewrittenCompact = rewrittenLower.replace(/,/g, "");

  const tracked = [
    ...origFacts.currencies,
    ...origFacts.percentages,
    ...origFacts.dates,
    ...origFacts.times,
    ...origFacts.urls,
    ...origFacts.emails,
    ...origFacts.mentions,
    ...(Array.isArray(expectedFacts) ? expectedFacts : []),
  ];

  // Deduplicate case-insensitively while preserving display casing
  const dedupMap = new Map();
  for (const item of tracked) {
    const key = normalizeFact(item).toLowerCase();
    if (key && !dedupMap.has(key)) dedupMap.set(key, normalizeFact(item));
  }
  const allTracked = [...dedupMap.values()];

  const preservedFacts = [];
  const missingFacts = [];
  for (const fact of allTracked) {
    if (tokenPresent(rewrittenLower, rewrittenCompact, fact)) {
      preservedFacts.push(fact);
    } else {
      missingFacts.push(fact);
    }
  }

  // Check standalone numeric values dropped or hallucinated
  const origNumSet = new Set(origFacts.numbers);
  const rewNumSet = new Set(rewFacts.numbers);
  const droppedNumbers = origFacts.numbers.filter((n) => !rewNumSet.has(n));
  const addedNumbers = rewFacts.numbers.filter((n) => !origNumSet.has(n));

  // Negation polarity parity check:
  // If original has an explicit negation polarity (odd/present vs absent) and rewritten flips it
  const origNegCount = origFacts.negations.length;
  const rewNegCount = rewFacts.negations.length;
  const negationWarning =
    (origNegCount > 0 && rewNegCount === 0) ||
    (origNegCount === 0 && rewNegCount > 0) ||
    origNegCount % 2 !== rewNegCount % 2;

  const totalFacts = Math.max(1, allTracked.length + origFacts.numbers.length);
  const retainedCount = preservedFacts.length + (origFacts.numbers.length - droppedNumbers.length);
  const retentionRatio = retainedCount / totalFacts;

  let score = Math.round(retentionRatio * 100);
  score -= addedNumbers.length * 15;
  if (negationWarning) score -= 35;
  if (missingFacts.length > 0) score -= Math.min(40, missingFacts.length * 12);
  score = Math.max(0, Math.min(100, score));

  const passed =
    missingFacts.length === 0 &&
    droppedNumbers.length === 0 &&
    addedNumbers.length === 0 &&
    !negationWarning;

  return {
    passed,
    score,
    preservedFacts,
    missingFacts,
    droppedNumbers,
    addedNumbers,
    negationWarning,
    origNegCount,
    rewNegCount,
  };
}

export function loadDataset(filePath = DATASET_PATH) {
  const lines = fs
    .readFileSync(filePath, "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return lines.map((line, idx) => {
    try {
      return JSON.parse(line);
    } catch (err) {
      throw new Error(`Invalid JSON on line ${idx + 1} of ${filePath}: ${err.message}`);
    }
  });
}

function runSelfTest() {
  const rows = loadDataset();
  assert.equal(rows.length, 100, `Expected exactly 100 benchmark cases, found ${rows.length}`);

  const ids = new Set();
  const categories = new Map();
  let goodPassed = 0;
  let driftCaught = 0;
  const failures = [];

  for (const row of rows) {
    assert.ok(row.id && !ids.has(row.id), `Duplicate or missing id: ${row.id}`);
    ids.add(row.id);
    categories.set(row.category, (categories.get(row.category) || 0) + 1);

    const good = scoreRewrite(row.source, row.referenceGoodRewrite, row.expectedFacts);
    if (good.passed) {
      goodPassed++;
    } else {
      failures.push({ id: row.id, kind: "referenceGoodRewrite_failed", detail: good });
    }

    const drift = scoreRewrite(row.source, row.adversarialDriftRewrite, row.expectedFacts);
    if (!drift.passed) {
      driftCaught++;
    } else {
      failures.push({ id: row.id, kind: "adversarialDriftRewrite_missed", detail: drift });
    }
  }

  console.log(`Rewrite Fidelity Benchmark (RFB-100) Self-Test`);
  console.log(`- Cases loaded: ${rows.length} across ${categories.size} workplace domains`);
  console.log(`- Reference faithful rewrites passed: ${goodPassed}/${rows.length}`);
  console.log(`- Adversarial drift rewrites caught:  ${driftCaught}/${rows.length}`);

  if (failures.length > 0) {
    console.error("Self-test failures:", JSON.stringify(failures.slice(0, 5), null, 2));
    process.exit(1);
  }
  console.log("[PASS] RFB-100 self-test passed (100% precision & 100% drift detection).");
}

function runEvaluation(inputPath, outputPath) {
  const dataset = loadDataset();
  const byId = new Map(dataset.map((row) => [row.id, row]));
  const predictions = loadDataset(inputPath);

  const byCategory = new Map();
  let evaluated = 0;
  let passedCount = 0;
  let zeroHallucination = 0;
  let negationAccurate = 0;
  let totalScore = 0;
  const details = [];

  for (const pred of predictions) {
    const row = byId.get(pred.id);
    if (!row) continue;
    const rewritten = pred.rewritten ?? pred.output ?? pred.text ?? "";
    const result = scoreRewrite(row.source, rewritten, row.expectedFacts);
    evaluated++;
    totalScore += result.score;
    if (result.passed) passedCount++;
    if (result.addedNumbers.length === 0) zeroHallucination++;
    if (!result.negationWarning) negationAccurate++;

    const cat = byCategory.get(row.category) || { total: 0, passed: 0, scoreSum: 0 };
    cat.total++;
    if (result.passed) cat.passed++;
    cat.scoreSum += result.score;
    byCategory.set(row.category, cat);

    details.push({ id: row.id, category: row.category, lensId: row.lensId, ...result });
  }

  assert.ok(evaluated > 0, "No matching case IDs found in predictions JSONL");

  const summary = {
    benchmark: "RFB-100",
    evaluated,
    passRatePct: Number(((passedCount / evaluated) * 100).toFixed(1)),
    avgScore: Number((totalScore / evaluated).toFixed(1)),
    zeroHallucinationPct: Number(((zeroHallucination / evaluated) * 100).toFixed(1)),
    negationAccuracyPct: Number(((negationAccurate / evaluated) * 100).toFixed(1)),
    byCategory: Object.fromEntries(
      [...byCategory.entries()].map(([k, v]) => [
        k,
        {
          total: v.total,
          passRatePct: Number(((v.passed / v.total) * 100).toFixed(1)),
          avgScore: Number((v.scoreSum / v.total).toFixed(1)),
        },
      ]),
    ),
    details,
  };

  console.log(`RFB-100 Evaluation Summary (${evaluated} cases):`);
  console.log(`- Full Fact-Fidelity Pass Rate: ${summary.passRatePct}%`);
  console.log(`- Mean Fidelity Score:          ${summary.avgScore}/100`);
  console.log(`- Zero-Hallucination Rate:      ${summary.zeroHallucinationPct}%`);
  console.log(`- Negation Polarity Accuracy:   ${summary.negationAccuracyPct}%`);

  if (outputPath) {
    fs.writeFileSync(outputPath, JSON.stringify(summary, null, 2));
    console.log(`Wrote detailed JSON report to ${outputPath}`);
  }
}

async function runMcpCrossCheck(limit = 5) {
  const rows = loadDataset().slice(0, limit);
  const MCP_URL = "https://api.zeroshot.now/mcp";
  const VERSION = "2026-07-28";

  async function verifyViaMcp(original, rewritten) {
    const res = await fetch(MCP_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        "MCP-Protocol-Version": VERSION,
        "Mcp-Method": "tools/call",
        "Mcp-Name": "verify_fidelity",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: "verify_fidelity",
          arguments: { original, rewritten },
          _meta: {
            "io.modelcontextprotocol/protocolVersion": VERSION,
            "io.modelcontextprotocol/clientCapabilities": {},
            "io.modelcontextprotocol/clientInfo": { name: "rewrite-fidelity-bench", version: "1.0.0" },
          },
        },
      }),
    });
    const text = await res.text();
    const lines = text
      .trim()
      .split(/\r?\n/)
      .filter((l) => l.startsWith("data:"))
      .map((l) => l.slice(5).trim());
    const rpc = JSON.parse(lines.length ? lines[lines.length - 1] : text);
    return rpc.result.structuredContent ?? JSON.parse(rpc.result.content[0].text);
  }

  for (const row of rows) {
    const good = await verifyViaMcp(row.source, row.referenceGoodRewrite);
    const drift = await verifyViaMcp(row.source, row.adversarialDriftRewrite);
    console.log(`[MCP] ${row.id}: good.passed=${good.passed} | drift.passed=${drift.passed}`);
  }
}

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--self-test") opts.selfTest = true;
    else if (a === "--mcp-check") opts.mcpCheck = true;
    else if (a === "--input") opts.input = argv[++i];
    else if (a === "--output") opts.output = argv[++i];
    else if (a === "--limit") opts.limit = Number(argv[++i]);
  }
  return opts;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.selfTest) {
    runSelfTest();
  } else if (opts.mcpCheck) {
    runMcpCrossCheck(opts.limit || 5).catch((err) => {
      console.error(err);
      process.exit(1);
    });
  } else if (opts.input) {
    runEvaluation(opts.input, opts.output);
  } else {
    console.log("Usage:\n  node eval.mjs --self-test\n  node eval.mjs --input predictions.jsonl [--output report.json]\n  node eval.mjs --mcp-check --limit 5");
  }
}
