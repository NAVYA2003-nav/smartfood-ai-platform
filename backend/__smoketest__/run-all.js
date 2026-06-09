/* eslint-disable no-console */
// Master smoke-test runner — executes all 6 module test suites sequentially
// and prints a consolidated summary.
//
// Usage:
//   node __smoketest__/run-all.js
//   PORT=5001 node __smoketest__/run-all.js

const { execSync } = require('child_process');
const path = require('path');

const SUITES = [
  { file: 'auth.smoke.js', name: 'Module 1 — Auth' },
  { file: 'donation.smoke.js', name: 'Module 3 — Donations' },
  { file: 'ngo.smoke.js', name: 'Module 4 — NGO' },
  { file: 'volunteer.smoke.js', name: 'Module 5 — Volunteer' },
  { file: 'admin.smoke.js', name: 'Module 6 — Admin' },
  { file: 'ai.smoke.js', name: 'Module 7 — AI' },
];

const PORT = process.env.PORT || 5000;
const results = [];

console.log('╔══════════════════════════════════════════════════╗');
console.log('║   SmartFood AI — Full Platform Smoke Test Suite   ║');
console.log('╚══════════════════════════════════════════════════╝\n');

for (const suite of SUITES) {
  const filePath = path.join(__dirname, suite.file);
  console.log(`\n${'═'.repeat(54)}`);
  console.log(`▶  ${suite.name}`);
  console.log('═'.repeat(54));

  const start = Date.now();
  let exitCode = 0;
  let output = '';

  try {
    output = execSync(`node "${filePath}"`, {
      env: { ...process.env, PORT: String(PORT) },
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    console.log(output);
  } catch (err) {
    output = err.stdout || '';
    console.log(output);
    if (err.stderr) console.error(err.stderr);
    exitCode = err.status ?? 1;
  }

  // Extract pass/fail counts — suites use either format:
  //   "=== RESULT: N passed, N failed ===" (modules 1-5)
  //   "Results: N passed, N failed"        (modules 6-7)
  const match = output.match(/(?:RESULT:|Results:)\s*(\d+)\s+passed,\s+(\d+)\s+failed/);
  const passed = match ? parseInt(match[1], 10) : '?';
  const failed = match ? parseInt(match[2], 10) : '?';
  const duration = ((Date.now() - start) / 1000).toFixed(1);

  results.push({ name: suite.name, passed, failed, duration, exitCode });
}

// ── Consolidated summary ──────────────────────────────────────────────────────
console.log(`\n${'═'.repeat(54)}`);
console.log('  CONSOLIDATED RESULTS');
console.log('═'.repeat(54));
console.log(`  ${'Suite'.padEnd(35)} ${'Pass'.padStart(5)} ${'Fail'.padStart(5)}`);
console.log(`  ${'─'.repeat(47)}`);

let totalPass = 0;
let totalFail = 0;
let allPassed = true;

for (const r of results) {
  const passStr = typeof r.passed === 'number' ? String(r.passed) : r.passed;
  const failStr = typeof r.failed === 'number' ? String(r.failed) : r.failed;
  const mark = r.failed === 0 ? '✓' : '✗';
  console.log(`  ${mark} ${r.name.padEnd(34)} ${passStr.padStart(5)} ${failStr.padStart(5)}  (${r.duration}s)`);
  if (typeof r.passed === 'number') totalPass += r.passed;
  if (typeof r.failed === 'number') totalFail += r.failed;
  if (r.failed !== 0) allPassed = false;
}

console.log(`  ${'─'.repeat(47)}`);
console.log(`  ${'TOTAL'.padEnd(35)} ${String(totalPass).padStart(5)} ${String(totalFail).padStart(5)}`);
console.log(`\n  ${allPassed ? 'ALL SUITES PASSED ✓' : `${totalFail} CHECKS FAILED — see above`}\n`);

process.exit(allPassed ? 0 : 1);
