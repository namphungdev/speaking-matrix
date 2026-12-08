#!/usr/bin/env node
/**
 * Deterministic 0-token check runner executing harness/checks.tsv by phase.
 * Usage: node harness/checks/run-all.mjs --phase <fast|pre-commit|pre-push|ci> [--continue-on-error]
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { REPO_ROOT } from '../hooks/_lib/policy-loader.mjs';

function parseArgs(argv) {
  let phase = 'fast';
  let continueOnError = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--phase' && argv[i + 1]) {
      phase = argv[i + 1];
      i++;
    } else if (argv[i] === '--continue-on-error') {
      continueOnError = true;
    }
  }
  return { phase, continueOnError };
}

function loadChecksTsv(tsvPath) {
  const lines = fs.readFileSync(tsvPath, 'utf8').split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split('\t');
    if (parts.length < 4) continue;
    rows.push({
      id: parts[0].trim(),
      phases: parts[1].split(',').map((p) => p.trim()),
      cwd: parts[2].trim(),
      command: parts[3].trim(),
      description: (parts[4] || '').trim(),
    });
  }
  return rows;
}

function main() {
  const { phase, continueOnError } = parseArgs(process.argv.slice(2));
  const tsvPath = path.join(REPO_ROOT, 'harness', 'checks.tsv');
  const checks = loadChecksTsv(tsvPath).filter((c) => c.phases.includes(phase));

  if (checks.length === 0) {
    console.error(`[run-all] No checks matched phase "${phase}" in harness/checks.tsv.`);
    process.exit(1);
  }

  console.log(`=== Harness Deterministic Checks (phase: ${phase}, count: ${checks.length}) ===`);
  const results = [];
  let failed = 0;

  for (const check of checks) {
    const cwd = path.resolve(REPO_ROOT, check.cwd);
    const start = Date.now();
    console.log(`\n--- [${check.id}] ${check.description || check.command} ---`);
    const res = spawnSync(check.command, {
      cwd,
      shell: true,
      stdio: 'inherit',
      env: process.env,
    });
    const elapsedMs = Date.now() - start;
    const ok = res.status === 0;
    results.push({ id: check.id, ok, code: res.status ?? 1, elapsedMs });
    if (!ok) {
      failed++;
      if (!continueOnError) {
        console.error(`\n[run-all] Stopping on first failure (${check.id}, exit ${res.status ?? 1}).`);
        break;
      }
    }
  }

  console.log('\n=== Summary ===');
  for (const r of results) {
    console.log(`  ${r.ok ? 'PASS' : 'FAIL'}  ${r.id.padEnd(24)} exit=${r.code} (${r.elapsedMs}ms)`);
  }

  process.exit(failed === 0 ? 0 : 1);
}

main();
