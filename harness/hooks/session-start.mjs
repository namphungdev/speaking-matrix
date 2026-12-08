#!/usr/bin/env node
/**
 * Layer 2 SessionStart Hook (AGENT_HARNESS_STANDARD.md §2.3)
 * Executes the 5-step initialization sequence:
 * 1. Verify active Git branch != protected trunk (main/master or origin/HEAD).
 * 2. Discover active ephemeral task artifacts in .work/<task>/.
 * 3. Ingest 1-line ADR summaries from docs/decisions/INDEX.md.
 * 4. Verify harness/ integrity against remote trunk.
 * 5. Report baseline runtime and workspace health.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { installFailClosedHandlers } from './_lib/fail-closed.mjs';
import { loadPolicy, REPO_ROOT } from './_lib/policy-loader.mjs';

installFailClosedHandlers('session-start');

function runGit(args, cwd) {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch {
    return '';
  }
}

function resolveRemoteTrunk(cwd, protectedBranches) {
  const originHead = runGit(['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'], cwd);
  if (originHead) return originHead;
  for (const branch of protectedBranches) {
    const exists = runGit(['rev-parse', '--verify', `origin/${branch}`], cwd);
    if (exists) return `origin/${branch}`;
  }
  return '';
}

function main() {
  const rootDir = process.env.HARNESS_REPO_ROOT ? path.resolve(process.env.HARNESS_REPO_ROOT) : REPO_ROOT;
  const policy = loadPolicy(path.join(rootDir, 'harness', 'policy.yaml'));
  const protectedBranches = policy?.git?.protected_branches || ['main', 'master'];

  // 1. Verify Git Branch
  const currentBranch = runGit(['rev-parse', '--abbrev-ref', 'HEAD'], rootDir);
  const remoteTrunk = resolveRemoteTrunk(rootDir, protectedBranches);
  const trunkShort = remoteTrunk.replace(/^origin\//, '');
  const isProtected =
    protectedBranches.includes(currentBranch) || (trunkShort && currentBranch === trunkShort);

  console.log(`[session-start] Branch: ${currentBranch || 'unknown'} (protected: ${protectedBranches.join(', ')})`);
  if (isProtected) {
    console.error(
      `[session-start] HALT: Active branch "${currentBranch}" is a protected trunk branch. ` +
        'Create a task branch (e.g., feat/<###-feature>, design/<slug>, chore/<slug>) before editing files.',
    );
    if (process.env.HARNESS_STRICT_SESSION_START === '1') {
      process.exit(2);
    }
  }

  // 2. Discover .work/<task>/ state
  const workDir = path.join(rootDir, '.work');
  if (fs.existsSync(workDir)) {
    const tasks = fs
      .readdirSync(workDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
      .map((d) => d.name);
    if (tasks.length > 0) {
      console.log(`[session-start] Active .work/ folders: ${tasks.join(', ')}`);
    }
  }

  // 3. Ingest docs/decisions/INDEX.md
  const adrIndexPath = path.join(rootDir, 'docs', 'decisions', 'INDEX.md');
  if (fs.existsSync(adrIndexPath)) {
    const lines = fs
      .readFileSync(adrIndexPath, 'utf8')
      .split(/\r?\n/)
      .filter((l) => /^\|\s*\d{4}\s*\|/.test(l));
    console.log(`[session-start] Loaded ${lines.length} ADR summary row(s) from docs/decisions/INDEX.md`);
  }

  // 4. Harness integrity diff against remote trunk
  if (remoteTrunk) {
    const harnessExistsOnTrunk = runGit(['cat-file', '-e', `${remoteTrunk}:harness/checks.tsv`], rootDir);
    if (harnessExistsOnTrunk !== '') {
      const diff = runGit(['diff', '--name-only', `${remoteTrunk}...HEAD`, '--', 'harness/', '.githooks/', '.github/workflows/'], rootDir);
      if (diff) {
        console.log(`[session-start] NOTICE: Local harness/governance diff vs ${remoteTrunk}:\n${diff}`);
      }
    }
  }

  // 5. Environment baseline
  const dirty = runGit(['status', '--porcelain'], rootDir);
  const dirtyCount = dirty ? dirty.split(/\r?\n/).length : 0;
  console.log(`[session-start] Baseline OK (node ${process.version}, uncommitted entries: ${dirtyCount}).`);
  process.exit(0);
}

main();
