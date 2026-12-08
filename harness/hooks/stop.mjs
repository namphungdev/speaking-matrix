#!/usr/bin/env node
/**
 * Layer 2 Stop Hook (AGENT_HARNESS_STANDARD.md §1.2 + [BS-3] 3-Attempt Circuit Breaker)
 * Runs fast deterministic checks when the workspace has uncommitted changes.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { installFailClosedHandlers } from './_lib/fail-closed.mjs';
import { REPO_ROOT } from './_lib/policy-loader.mjs';

installFailClosedHandlers('stop');

const STATE_FILE = path.join(REPO_ROOT, '.work', '.stop-gate-state.json');
const MAX_ATTEMPTS = 3;

function readFailures() {
  try {
    if (!fs.existsSync(STATE_FILE)) return 0;
    const data = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    return Number.isInteger(data.consecutiveFailures) ? data.consecutiveFailures : 0;
  } catch {
    return 0;
  }
}

function writeFailures(count) {
  try {
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify({ consecutiveFailures: count }, null, 2), 'utf8');
  } catch {
    // Best-effort state persistence inside gitignored .work/
  }
}

function main() {
  try {
    fs.readFileSync(0, 'utf8');
  } catch {
    // Ignore optional stdin
  }

  const status = spawnSync('git', ['status', '--porcelain'], { cwd: REPO_ROOT, encoding: 'utf8' });
  if (!status.stdout || !status.stdout.trim()) {
    writeFailures(0);
    process.exit(0);
  }

  const attempts = readFailures();
  if (attempts >= MAX_ATTEMPTS) {
    console.error(
      `[stop] [BS-3] Circuit breaker tripped (${MAX_ATTEMPTS}/${MAX_ATTEMPTS} consecutive failures). ` +
        'STOP coding, preserve working tree, write .work/<task>/debug-failure.md, and escalate to Human.',
    );
    writeFailures(0);
    process.exit(0);
  }

  const res = spawnSync(process.execPath, [path.join(REPO_ROOT, 'harness', 'checks', 'run-all.mjs'), '--phase', 'fast'], {
    cwd: REPO_ROOT,
    stdio: 'inherit',
  });

  if (res.status !== 0) {
    const next = attempts + 1;
    writeFailures(next);
    console.error(`[stop] Fast harness checks failed (attempt ${next}/${MAX_ATTEMPTS}). Fix errors with a distinct hypothesis.`);
    process.exit(2);
  }

  writeFailures(0);
  process.exit(0);
}

main();
