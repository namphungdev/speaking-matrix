import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');
const LOG_DIR = path.join(ROOT_DIR, '.agents', '.logs');
const LOG_FILE = path.join(LOG_DIR, 'harness.log');
const STATE_FILE = path.join(LOG_DIR, 'stop-gate-state.json');
const MAX_RETRIES = 3;

function appendLog(level, message) {
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    const ts = new Date().toISOString();
    fs.appendFileSync(LOG_FILE, `${ts} [${level}] ${message}\n`, 'utf8');
  } catch {
    // Best-effort logging
  }
}

function readRetryCount() {
  try {
    if (!fs.existsSync(STATE_FILE)) return 0;
    const data = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    return Number.isInteger(data.consecutiveFailures) ? data.consecutiveFailures : 0;
  } catch {
    return 0;
  }
}

function writeRetryCount(count) {
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify({ consecutiveFailures: count }, null, 2), 'utf8');
  } catch {
    // Best-effort state write
  }
}

function main() {
  // Drain stdin if provided
  try {
    fs.readFileSync(0, 'utf8');
  } catch {
    // Ignore
  }

  const gitStatus = spawnSync('git status --porcelain', {
    cwd: ROOT_DIR,
    shell: true,
    encoding: 'utf8',
  });

  const hasChanges = Boolean(gitStatus.stdout && gitStatus.stdout.trim().length > 0);
  if (!hasChanges) {
    writeRetryCount(0);
    process.exit(0);
  }

  const retries = readRetryCount();
  if (retries >= MAX_RETRIES) {
    appendLog('WARN', `stop-verify-gate reached max retries (${MAX_RETRIES}); allowing stop.`);
    writeRetryCount(0);
    process.exit(0);
  }

  const validate = spawnSync('node .agents/scripts/validate.mjs', {
    cwd: ROOT_DIR,
    shell: true,
    stdio: 'inherit',
  });

  if (validate.status !== 0) {
    const nextCount = retries + 1;
    writeRetryCount(nextCount);
    appendLog('BLOCK', `stop-verify-gate validation failed (attempt ${nextCount}/${MAX_RETRIES}).`);
    console.error(`[stop-verify-gate] Validation failed (attempt ${nextCount}/${MAX_RETRIES}). Fix errors before stopping.`);
    process.exit(2);
  }

  writeRetryCount(0);
  appendLog('PASS', 'stop-verify-gate validation passed.');
  process.exit(0);
}

main();
