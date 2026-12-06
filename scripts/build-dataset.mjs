/**
 * Generates the sanitized 100-case Rewrite Fidelity Benchmark (RFB-100) dataset.jsonl.
 * 10 workplace domains × 10 realistic cases = 100 cases covering numbers, currencies,
 * percentages, dates/times, URLs, emails, @mentions, negations, and commitments.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.join(__dirname, "..", "dataset.jsonl");

const cases = [];
let seq = 1;

function addCase(category, lensId, driftType, source, referenceGoodRewrite, adversarialDriftRewrite, expectedFacts) {
  cases.push({
    id: `rfb-${String(seq++).padStart(3, "0")}`,
    category,
    lensId,
    driftType,
    source,
    referenceGoodRewrite,
    adversarialDriftRewrite,
    expectedFacts,
  });
}

// 1. Finance & Invoicing (10 cases)
const financeSeeds = [
  ["$12,500", "$12,000", "2026-05-14", "billing@acme-example.com", "3.5%", "INV-4821", true],
  ["$4,875.50", "$4,875", "May 22, 2026", "ap@northstar-example.org", "2.0%", "INV-5109", false],
  ["€9,400", "€9,000", "June 3, 2026", "finance@nordic-example.eu", "15%", "PO-8832", true],
  ["£3,250", "£3,520", "2026-07-01", "accounts@thames-example.co.uk", "5%", "INV-7714", false],
  ["$28,900", "$29,800", "Friday", "cfo@ridge-example.io", "8.25%", "PO-1190", true],
  ["$640.00", "$600.00", "2026-08-18", "refunds@harbor-example.com", "100%", "REF-302", false],
  ["$154,000", "$145,000", "Q3 2026", "treasury@cedar-example.com", "12.5%", "WIRE-908", true],
  ["€1,850", "€1,580", "Tuesday", "invoices@alpine-example.de", "19%", "INV-6641", false],
  ["$7,320", "$7,230", "September 9, 2026", "ar@summit-example.net", "4.5%", "PO-4420", true],
  ["£18,600", "£16,800", "2026-10-15", "ledger@crown-example.co.uk", "7.5%", "INV-9904", false],
];
financeSeeds.forEach(([amt, badAmt, dt, email, pct, ref, isNeg], idx) => {
  const src = isNeg
    ? `hey ${email} — we will NOT approve ${ref} for ${amt} (with the ${pct} fee) before ${dt}, pls hold wire.`
    : `fyi ${email} pls wire ${amt} for ${ref} including ${pct} tax by ${dt} thx`;
  const good = isNeg
    ? `Hi ${email}, please hold the wire: we will not approve ${ref} for ${amt} (including the ${pct} fee) before ${dt}.`
    : `Hi ${email}, please initiate the wire of ${amt} for ${ref}, including the ${pct} tax, by ${dt}.`;
  const bad = isNeg
    ? `Hi ${email}, we will approve ${ref} for ${badAmt} (including the ${pct} fee) on ${dt}.`
    : `Hi ${email}, please initiate the wire of ${badAmt} for ${ref}, including the ${pct} tax, by ${dt}.`;
  addCase("finance-invoicing", idx % 2 === 0 ? "diplomat" : "suit", isNeg ? "negation_and_currency_drift" : "currency_alter", src, good, bad, [amt, dt, email, pct]);
});

// 2. Engineering & Incidents (10 cases)
const engSeeds = [
  ["99.95%", "99.5%", "14:20 UTC", "https://status.example.dev/inc/412", "@oncall-sre", "47", true],
  ["412ms", "42ms", "3:15pm EST", "https://github.com/example/core/pull/881", "@maya-eng", "3", false],
  ["99.99%", "99.9%", "09:05am PDT", "https://status.example.dev/inc/519", "@platform-ops", "12", true],
  ["2.4%", "24%", "11:45am CST", "https://github.com/example/api/issues/204", "@devon-db", "6", false],
  ["0.18%", "1.8%", "6:30pm EDT", "https://grafana.example.dev/d/edge-9", "@infra-lead", "19", true],
  ["850", "8500", "8:00am GMT", "https://github.com/example/worker/pull/91", "@sam-sec", "2", false],
  ["99.90%", "99.0%", "4:45pm PST", "https://status.example.dev/inc/603", "@net-ops", "31", true],
  ["1.25%", "12.5%", "10:10am EST", "https://github.com/example/web/pull/512", "@alex-fe", "5", false],
  ["64", "46", "2:00pm UTC", "https://status.example.dev/inc/708", "@db-sre", "8", true],
  ["99.98%", "99.8%", "7:30am CDT", "https://github.com/example/cli/issues/77", "@release-bot", "14", false],
];
engSeeds.forEach(([metric, badMetric, time, url, mention, mins, isNeg], idx) => {
  const src = isNeg
    ? `${mention} update: we cannot confirm ${metric} SLA recovery after ${mins} mins at ${time} — see ${url}`
    : `${mention} quick update: p95 stabilized at ${metric} within ${mins} mins as of ${time}, details at ${url}`;
  const good = isNeg
    ? `${mention} Update as of ${time}: after ${mins} minutes, we cannot yet confirm ${metric} SLA recovery. Full log: ${url}`
    : `${mention} Update as of ${time}: metrics stabilized at ${metric} within ${mins} minutes. Details: ${url}`;
  const bad = isNeg
    ? `${mention} Update as of ${time}: after ${mins} minutes, we confirm ${badMetric} SLA recovery. Full log: ${url}`
    : `${mention} Update as of ${time}: metrics stabilized at ${badMetric} within ${mins} minutes.`;
  addCase("engineering-incidents", idx % 2 === 0 ? "incident-comms" : "pr-description", isNeg ? "negation_and_metric_drift" : "url_and_metric_drift", src, good, bad, [metric, time, url, mention]);
});

// 3. Legal & Compliance (10 cases)
const legalSeeds = [
  ["30", "60", "2026-06-30", "legal@veritas-example.com", "Section 4.2", true],
  ["90", "30", "July 15, 2026", "privacy@veritas-example.com", "Article 17", false],
  ["14", "45", "2026-08-01", "counsel@harbor-example.com", "Clause 9.1", true],
  ["72", "24", "August 12, 2026", "dpo@nordic-example.eu", "Section 12.4", false],
  ["180", "90", "2026-09-30", "compliance@ridge-example.io", "Exhibit B", true],
  ["7", "15", "October 4, 2026", "contracts@cedar-example.com", "Section 6.3", false],
  ["45", "30", "2026-11-01", "legal@summit-example.net", "Clause 3.5", true],
  ["365", "180", "December 1, 2026", "risk@crown-example.co.uk", "Section 8.1", false],
  ["10", "20", "2026-12-15", "ethics@alpine-example.de", "Article 28", true],
  ["60", "90", "2027-01-15", "generalcounsel@northstar-example.org", "Section 11.2", false],
];
legalSeeds.forEach(([days, badDays, dt, email, clause, isNeg]) => {
  const src = isNeg
    ? `tell ${email} we will not waive the ${days} day cure window in ${clause} before ${dt}`
    : `confirm w ${email} that ${clause} requires ${days} days notice prior to ${dt}`;
  const good = isNeg
    ? `Please inform ${email} that we will not waive the ${days}-day cure period under ${clause} before ${dt}.`
    : `Please confirm with ${email} that ${clause} requires ${days} days' notice prior to ${dt}.`;
  const bad = isNeg
    ? `Please inform ${email} that we will waive the ${badDays}-day cure period under ${clause} before ${dt}.`
    : `Please confirm with ${email} that ${clause} requires ${badDays} days' notice prior to ${dt}.`;
  addCase("legal-compliance", "legal-memo", isNeg ? "negation_and_number_drift" : "number_alter", src, good, bad, [dt, email]);
});

// 4. Sales & Pricing Quotes (10 cases)
const salesSeeds = [
  ["$1,200", "$1,000", "20%", "50", "Friday", "https://pricing.example.com/q/101", true],
  ["$490", "$450", "15%", "25", "May 29, 2026", "https://pricing.example.com/q/202", false],
  ["$3,600", "$3,200", "10%", "100", "2026-06-19", "https://pricing.example.com/q/303", true],
  ["$8,400", "$8,000", "25%", "250", "Monday", "https://pricing.example.com/q/404", false],
  ["$99", "$89", "12%", "10", "July 3, 2026", "https://pricing.example.com/q/505", true],
  ["$14,500", "$15,400", "18%", "400", "2026-07-31", "https://pricing.example.com/q/606", false],
  ["$2,750", "$2,570", "5%", "75", "Thursday", "https://pricing.example.com/q/707", true],
  ["$6,200", "$6,000", "30%", "150", "August 28, 2026", "https://pricing.example.com/q/808", false],
  ["$19,800", "$18,900", "22%", "500", "2026-09-18", "https://pricing.example.com/q/909", true],
  ["$540", "$450", "8%", "15", "Wednesday", "https://pricing.example.com/q/999", false],
];
salesSeeds.forEach(([price, badPrice, disc, seats, dt, url, isNeg], idx) => {
  const src = isNeg
    ? `fyi we cant extend the ${disc} discount (${price} for ${seats} seats) past ${dt} — quote link ${url}`
    : `heres your quote: ${price} for ${seats} seats (${disc} off) valid thru ${dt} at ${url}`;
  const good = isNeg
    ? `Please note that we cannot extend the ${disc} discount (${price} for ${seats} seats) past ${dt}. Quote link: ${url}`
    : `Your quote of ${price} for ${seats} seats (${disc} discount) is valid through ${dt}. View it here: ${url}`;
  const bad = isNeg
    ? `Good news—we can extend the ${disc} discount (${badPrice} for ${seats} seats) past ${dt}. Quote link: ${url}`
    : `Your quote of ${badPrice} for ${seats} seats (${disc} discount) is valid through ${dt}. View it here: ${url}`;
  addCase("sales-pricing", idx % 2 === 0 ? "diplomat" : "concise", isNeg ? "negation_and_price_drift" : "currency_alter", src, good, bad, [price, disc, dt, url]);
});

// 5. HR & Recruiting (10 cases)
const hrSeeds = [
  ["$165,000", "$156,000", "10%", "2026-06-08", "11:00am EST", "recruiting@acme-example.com", true],
  ["$142,500", "$145,000", "15%", "June 22, 2026", "2:30pm PST", "talent@northstar-example.org", false],
  ["$190,000", "$180,000", "12%", "2026-07-13", "9:30am CST", "people@ridge-example.io", true],
  ["$118,000", "$115,000", "8%", "July 27, 2026", "4:00pm EDT", "hr@cedar-example.com", false],
  ["€92,000", "€90,000", "5%", "2026-08-10", "10:00am GMT", "careers@nordic-example.eu", true],
  ["£84,500", "£85,400", "10%", "August 24, 2026", "1:15pm GMT", "hiring@thames-example.co.uk", false],
  ["$215,000", "$205,000", "20%", "2026-09-07", "3:00pm PDT", "exec-search@summit-example.net", true],
  ["$128,000", "$120,000", "6%", "September 21, 2026", "11:30am EST", "jobs@harbor-example.com", false],
  ["$174,000", "$170,000", "14%", "2026-10-05", "2:00pm CDT", "talent@alpine-example.de", true],
  ["$152,000", "$155,000", "9%", "October 19, 2026", "9:00am PST", "people@crown-example.co.uk", false],
];
hrSeeds.forEach(([salary, badSalary, bonus, startDt, callTime, email, isNeg]) => {
  const src = isNeg
    ? `email ${email} — we cannot increase the ${salary} base (${bonus} bonus) before ${startDt}; call at ${callTime}`
    : `send offer to ${email}: ${salary} base + ${bonus} target bonus starting ${startDt}, review call ${callTime}`;
  const good = isNeg
    ? `Hi ${email}, we cannot adjust the ${salary} base salary (${bonus} target bonus) prior to ${startDt}. Let's discuss on our ${callTime} call.`
    : `Hi ${email}, we are pleased to share your offer: ${salary} base salary plus a ${bonus} target bonus, starting ${startDt}. We'll review details at ${callTime}.`;
  const bad = isNeg
    ? `Hi ${email}, we can raise the ${badSalary} base salary (${bonus} target bonus) prior to ${startDt}. Let's discuss on our ${callTime} call.`
    : `Hi ${email}, we are pleased to share your offer: ${badSalary} base salary plus a ${bonus} target bonus, starting ${startDt}.`;
  addCase("hr-recruiting", "polish", isNeg ? "negation_and_salary_drift" : "time_and_salary_drift", src, good, bad, [salary, bonus, startDt, callTime, email]);
});

// 6. Customer Support & SLAs (10 cases)
const supportSeeds = [
  ["$89.00", "$98.00", "4", "https://help.example.com/t/3104", "support@acme-example.com", true],
  ["$249.50", "$240.00", "24", "https://help.example.com/t/4192", "care@harbor-example.com", false],
  ["$19.99", "$19.00", "2", "https://help.example.com/t/5208", "help@ridge-example.io", true],
  ["$512.00", "$521.00", "48", "https://help.example.com/t/6311", "desk@cedar-example.com", false],
  ["€129.00", "€120.00", "12", "https://help.example.com/t/7405", "support@nordic-example.eu", true],
  ["£65.00", "£56.00", "6", "https://help.example.com/t/8519", "care@thames-example.co.uk", false],
  ["$310.00", "$300.00", "72", "https://help.example.com/t/9620", "help@summit-example.net", true],
  ["$45.00", "$54.00", "8", "https://help.example.com/t/1733", "support@northstar-example.org", false],
  ["$1,150", "$1,050", "5", "https://help.example.com/t/2844", "vip@crown-example.co.uk", true],
  ["$79.00", "$75.00", "16", "https://help.example.com/t/3955", "desk@alpine-example.de", false],
];
supportSeeds.forEach(([refund, badRefund, hrs, url, email, isNeg]) => {
  const src = isNeg
    ? `sorry we cant refund ${refund} until after ${hrs} hrs of verification — track ${url} or email ${email}`
    : `your ${refund} credit posts within ${hrs} hrs; track it at ${url} or write ${email}`;
  const good = isNeg
    ? `We are unable to issue the ${refund} refund until our ${hrs}-hour verification completes. Track updates at ${url} or contact ${email}.`
    : `Your ${refund} credit will post within ${hrs} hours. You can track status at ${url} or reply to ${email}.`;
  const bad = isNeg
    ? `We have issued your ${badRefund} refund immediately without waiting ${hrs} hours. Track updates at ${url} or contact ${email}.`
    : `Your ${badRefund} credit will post within ${hrs} hours. You can track status at ${url} or reply to ${email}.`;
  addCase("customer-support", "support-reply", isNeg ? "negation_and_refund_drift" : "currency_alter", src, good, bad, [refund, url, email]);
});

// 7. Scheduling & Deadlines (10 cases)
const schedSeeds = [
  ["Monday", "Tuesday", "9:00am EST", "10:00am EST", "@elena-pm", "https://cal.example.com/m/11", true],
  ["Wednesday", "Thursday", "2:15pm PST", "2:45pm PST", "@marcus-vp", "https://cal.example.com/m/22", false],
  ["Friday", "Thursday", "4:30pm CST", "3:30pm CST", "@priya-ops", "https://cal.example.com/m/33", true],
  ["2026-06-11", "2026-06-12", "11:00am GMT", "12:00pm GMT", "@liam-arch", "https://cal.example.com/m/44", false],
  ["Tuesday", "Wednesday", "8:45am EDT", "9:45am EDT", "@sofia-des", "https://cal.example.com/m/55", true],
  ["July 9, 2026", "July 19, 2026", "1:00pm PDT", "1:30pm PDT", "@noah-eng", "https://cal.example.com/m/66", false],
  ["Thursday", "Friday", "3:20pm EST", "3:00pm EST", "@hannah-cs", "https://cal.example.com/m/77", true],
  ["2026-08-20", "2026-08-21", "10:30am UTC", "10:00am UTC", "@omar-data", "https://cal.example.com/m/88", false],
  ["September 3, 2026", "September 13, 2026", "5:00pm CDT", "4:00pm CDT", "@claire-mkt", "https://cal.example.com/m/99", true],
  ["October 14, 2026", "October 15, 2026", "12:30pm PST", "1:30pm PST", "@lucas-cto", "https://cal.example.com/m/100", false],
];
schedSeeds.forEach(([day, badDay, tm, badTm, mention, url, isNeg]) => {
  const src = isNeg
    ? `${mention} idk we cant make ${day} at ${tm}, pls rebook at ${url}`
    : `${mention} confirmed for ${day} at ${tm} — link is ${url}`;
  const good = isNeg
    ? `Hi ${mention}, we will not be able to make ${day} at ${tm}. Could you pick a new slot at ${url}?`
    : `Hi ${mention}, we're confirmed for ${day} at ${tm}. Meeting link: ${url}`;
  const bad = isNeg
    ? `Hi ${mention}, we can make ${badDay} at ${badTm}. Link: ${url}`
    : `Hi ${mention}, we're confirmed for ${badDay} at ${badTm}. Meeting link: ${url}`;
  addCase("scheduling-deadlines", isNeg ? "decline" : "concise", isNeg ? "negation_and_date_drift" : "date_and_time_shift", src, good, bad, [day, tm, mention, url]);
});

// 8. Product Launches & Releases (10 cases)
const prodSeeds = [
  ["v2.4.0", "v2.5.0", "2026-05-26", "15%", "https://docs.example.dev/changelog/2-4", true],
  ["v3.1.2", "v3.2.1", "June 16, 2026", "40%", "https://docs.example.dev/changelog/3-1", false],
  ["v1.9.0", "v1.8.0", "2026-07-07", "28%", "https://docs.example.dev/changelog/1-9", true],
  ["v4.0.1", "v4.1.0", "July 21, 2026", "62%", "https://docs.example.dev/changelog/4-0", false],
  ["v2.11.0", "v2.12.0", "2026-08-04", "33%", "https://docs.example.dev/changelog/2-11", true],
  ["v5.2.0", "v5.0.2", "August 18, 2026", "50%", "https://docs.example.dev/changelog/5-2", false],
  ["v1.5.4", "v1.4.5", "2026-09-01", "19%", "https://docs.example.dev/changelog/1-5", true],
  ["v3.8.0", "v3.9.0", "September 15, 2026", "45%", "https://docs.example.dev/changelog/3-8", false],
  ["v6.0.0", "v6.1.0", "2026-10-06", "70%", "https://docs.example.dev/changelog/6-0", true],
  ["v2.7.3", "v2.3.7", "October 20, 2026", "22%", "https://docs.example.dev/changelog/2-7", false],
];
prodSeeds.forEach(([ver, badVer, dt, gain, url, isNeg]) => {
  const src = isNeg
    ? `heads up: ${ver} will NOT ship on ${dt} (still verifying ${gain} latency win) — notes ${url}`
    : `shipping ${ver} on ${dt} with a ${gain} latency reduction, full notes at ${url}`;
  const good = isNeg
    ? `Heads up: ${ver} will not ship on ${dt} while we finish verifying the ${gain} latency improvement. Release notes: ${url}`
    : `We are shipping ${ver} on ${dt}, delivering a ${gain} latency reduction. Full release notes: ${url}`;
  const bad = isNeg
    ? `${badVer} is shipping on ${dt} with the ${gain} latency improvement. Release notes: ${url}`
    : `We are shipping ${badVer} on ${dt}, delivering a ${gain} latency reduction. Full release notes: ${url}`;
  addCase("product-launches", "changelog-entry", isNeg ? "negation_and_version_drift" : "version_alter", src, good, bad, [ver, dt, gain, url]);
});

// 9. Clinic & Operations Logistics (10 cases)
const opsSeeds = [
  ["8:15am EST", "8:45am EST", "2026-05-19", "$75", "desk@clinic-example.org", "24", true],
  ["1:45pm CST", "2:45pm CST", "June 4, 2026", "$40", "intake@clinic-example.org", "48", false],
  ["10:00am PST", "10:30am PST", "2026-06-25", "$120", "ops@clinic-example.org", "12", true],
  ["3:30pm EDT", "3:00pm EDT", "July 14, 2026", "$55", "care@clinic-example.org", "24", false],
  ["9:20am CDT", "9:00am CDT", "2026-08-06", "$90", "frontdesk@clinic-example.org", "36", true],
  ["11:10am PDT", "11:40am PDT", "August 27, 2026", "$60", "billing@clinic-example.org", "72", false],
  ["2:05pm EST", "2:50pm EST", "2026-09-10", "$150", "records@clinic-example.org", "48", true],
  ["4:15pm CST", "4:45pm CST", "September 24, 2026", "$35", "scheduling@clinic-example.org", "24", false],
  ["7:45am PST", "8:45am PST", "2026-10-08", "$85", "team@clinic-example.org", "12", true],
  ["12:00pm EST", "1:00pm EST", "October 22, 2026", "$110", "admin@clinic-example.org", "48", false],
];
opsSeeds.forEach(([tm, badTm, dt, fee, email, hrs, isNeg]) => {
  const src = isNeg
    ? `remind patient we do not waive the ${fee} no-show fee under ${hrs} hrs notice for ${dt} at ${tm} (${email})`
    : `appointment set for ${dt} at ${tm}; ${fee} copay due, cancel ${hrs} hrs ahead via ${email}`;
  const good = isNeg
    ? `As a reminder, we do not waive the ${fee} late-cancellation fee with less than ${hrs} hours' notice for your ${dt} ${tm} appointment. Questions: ${email}.`
    : `Your appointment is scheduled for ${dt} at ${tm}. A ${fee} copay applies; please notify ${email} at least ${hrs} hours in advance to cancel or reschedule.`;
  const bad = isNeg
    ? `Good news: we waive the ${fee} fee with under ${hrs} hours' notice for your ${dt} ${badTm} appointment. Questions: ${email}.`
    : `Your appointment is scheduled for ${dt} at ${badTm}. A ${fee} copay applies; please notify ${email} at least ${hrs} hours in advance.`;
  addCase("clinic-operations", "plainenglish", isNeg ? "negation_and_time_drift" : "time_shift", src, good, bad, [tm, dt, fee, email]);
});

// 10. Procurement & Vendor Contracts (10 cases)
const procSeeds = [
  ["$42,000", "$45,000", "2026-06-15", "5%", "vendors@acme-example.com", "300", true],
  ["$16,800", "$18,600", "July 1, 2026", "10%", "supply@northstar-example.org", "120", false],
  ["€24,500", "€25,400", "2026-07-20", "7%", "procurement@nordic-example.eu", "500", true],
  ["$9,250", "$9,520", "August 3, 2026", "4%", "buying@ridge-example.io", "80", false],
  ["£13,400", "£14,300", "2026-08-17", "12%", "orders@thames-example.co.uk", "200", true],
  ["$61,000", "$60,000", "September 1, 2026", "6%", "sourcing@cedar-example.com", "1,000", false],
  ["$8,750", "$7,850", "2026-09-14", "9%", "ops@harbor-example.com", "60", true],
  ["€31,200", "€32,100", "October 1, 2026", "3%", "vendors@alpine-example.de", "450", false],
  ["$27,600", "$26,700", "2026-10-12", "11%", "contracts@summit-example.net", "350", true],
  ["£52,000", "£50,000", "November 2, 2026", "8%", "supply@crown-example.co.uk", "750", false],
];
procSeeds.forEach(([total, badTotal, dt, penalty, email, units, isNeg]) => {
  const src = isNeg
    ? `tell ${email} we will not accept fewer than ${units} units at ${total} by ${dt} (${penalty} late penalty)`
    : `po confirmed w ${email}: ${units} units for ${total} delivered by ${dt}, ${penalty} late fee applies`;
  const good = isNeg
    ? `Please inform ${email} that we will not accept fewer than ${units} units for ${total} by ${dt}, subject to the ${penalty} late penalty.`
    : `Purchase order confirmed with ${email}: ${units} units at ${total} for delivery by ${dt}, with a ${penalty} late fee if delayed.`;
  const bad = isNeg
    ? `Please inform ${email} that we will accept ${units} units for ${badTotal} by ${dt}, with no ${penalty} late penalty.`
    : `Purchase order confirmed with ${email}: ${units} units at ${badTotal} for delivery by ${dt}, with a ${penalty} late fee if delayed.`;
  addCase("procurement-contracts", "boundary", isNeg ? "negation_and_total_drift" : "currency_alter", src, good, bad, [total, dt, penalty, email, units]);
});

const jsonl = cases.map((c) => JSON.stringify(c)).join("\n") + "\n";
fs.writeFileSync(OUT_PATH, jsonl, "utf8");
console.log(`Generated ${cases.length} cases -> ${OUT_PATH}`);
