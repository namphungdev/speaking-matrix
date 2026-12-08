#!/usr/bin/env node
/**
 * Secrets & Protected-Path Hygiene Check (AGENT_HARNESS_STANDARD.md §1.5, §1.7, §4.1).
 * 1. Ensures no disallowed .env* / secrets.json / *.key / *.pfx / *.pem files are tracked or staged.
 * 2. Scans git diff added lines for leaked credentials/tokens/private keys.
 * 3. Ensures no ADR marked `status: accepted` at base/HEAD was modified or deleted.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { loadPolicy, REPO_ROOT } from '../hooks/_lib/policy-loader.mjs';
import { containsSecret } from '../hooks/_lib/secret-masker.mjs';

const FORBIDDEN_FILE_RE = [
  /(?:^|\/)\.env(?:\.[^/]+)?$/i,
  /(?:^|\/)secrets\.json$/i,
  /\.(?:key|pfx|pem)$/i,
];

function runGit(args, cwd) {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return '';
  }
}

function isAllowedPublicEnv(relPath, allowed) {
  const norm = relPath.replace(/\\/g, '/').toLowerCase();
  const base = path.posix.basename(norm);
  return allowed.some((a) => {
    const clean = a.replace(/\\/g, '/').toLowerCase();
    return norm === clean || base === clean;
  });
}

function main() {
  const policy = loadPolicy(path.join(REPO_ROOT, 'harness', 'policy.yaml'));
  const allowedEnv = policy?.secrets?.allowed_public_env_files || [];
  const errors = [];

  // 1. Check tracked + staged files for forbidden secret filenames
  const tracked = runGit(['ls-files'], REPO_ROOT).split(/\r?\n/).filter(Boolean);
  const staged = runGit(['diff', '--cached', '--name-only'], REPO_ROOT).split(/\r?\n/).filter(Boolean);
  const allCandidates = new Set([...tracked, ...staged]);

  for (const rel of allCandidates) {
    if (isAllowedPublicEnv(rel, allowedEnv)) continue;
    for (const re of FORBIDDEN_FILE_RE) {
      if (re.test(rel)) {
        errors.push(`Forbidden secret/env file tracked or staged: ${rel}`);
      }
    }
  }

  // 2. Scan unstaged + staged diff added lines for leaked secrets (excluding harness/fixtures and secret-masker itself)
  const diffText = runGit(['diff', 'HEAD', '--unified=0'], REPO_ROOT);
  const blocks = diffText.split(/^diff --git /m).slice(1);
  for (const block of blocks) {
    const lines = block.split(/\r?\n/);
    const header = lines[0]?.match(/^a\/(.+?)\s+b\/(.+)$/);
    if (!header) continue;
    const rel = header[2];
    if (rel.startsWith('harness/fixtures/') || rel === 'harness/hooks/_lib/secret-masker.mjs') continue;
    for (const line of lines) {
      if (line.startsWith('+++')) continue;
      if (line.startsWith('+') && containsSecret(line.slice(1))) {
        errors.push(`Potential secret pattern detected in diff of ${rel}`);
        break;
      }
    }
  }

  // 3. Verify no existing `status: accepted` ADR in HEAD was modified or deleted
  const changedAdrs = runGit(['diff', '--name-only', 'HEAD', '--', 'docs/decisions/'], REPO_ROOT)
    .split(/\r?\n/)
    .filter((f) => f && f.endsWith('.md') && !f.endsWith('INDEX.md') && !f.endsWith('0000-template.md'));

  for (const rel of changedAdrs) {
    const headContent = runGit(['show', `HEAD:${rel}`], REPO_ROOT);
    const fmMatch = headContent.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (fmMatch && /^\s*status\s*:\s*["']?accepted["']?\s*$/im.test(fmMatch[1])) {
      errors.push(`Immutable accepted ADR "${rel}" was modified or deleted. Draft a superseding ADR instead.`);
    }
  }

  if (errors.length > 0) {
    for (const e of errors) console.error(`  FAIL: ${e}`);
    console.error(`[secrets-and-paths] FAILED (${errors.length} violation(s)).`);
    process.exit(1);
  }

  console.log('[secrets-and-paths] PASS: Zero leaked secrets, disallowed env files, or accepted-ADR mutations.');
  process.exit(0);
}

main();
