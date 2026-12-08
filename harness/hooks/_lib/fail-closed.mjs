import fs from 'node:fs';

/**
 * Installs top-level fail-closed handlers so unhandled errors always abort with exit code 2.
 */
export function installFailClosedHandlers(hookName) {
  process.on('uncaughtException', (err) => {
    console.error(`[${hookName}] FAIL-CLOSED (exit 2): Unhandled exception: ${err?.message || err}`);
    process.exit(2);
  });
  process.on('unhandledRejection', (reason) => {
    console.error(`[${hookName}] FAIL-CLOSED (exit 2): Unhandled rejection: ${reason}`);
    process.exit(2);
  });
}

/**
 * Reads and parses JSON from stdin in strict fail-closed mode.
 * Empty, unreadable, or malformed JSON immediately exits with code 2.
 */
export function readStdinJsonFailClosed(hookName) {
  let raw = '';
  try {
    raw = fs.readFileSync(0, 'utf8');
  } catch (err) {
    console.error(`[${hookName}] FAIL-CLOSED (exit 2): Unable to read stdin: ${err?.message || err}`);
    process.exit(2);
  }

  if (!raw || !raw.trim()) {
    console.error(`[${hookName}] FAIL-CLOSED (exit 2): Empty stdin payload.`);
    process.exit(2);
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      console.error(`[${hookName}] FAIL-CLOSED (exit 2): Stdin JSON payload must be an object.`);
      process.exit(2);
    }
    return parsed;
  } catch (err) {
    console.error(`[${hookName}] FAIL-CLOSED (exit 2): Corrupted JSON payload: ${err?.message || err}`);
    process.exit(2);
  }
}
