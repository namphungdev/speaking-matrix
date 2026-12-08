#!/usr/bin/env node
/**
 * [PATCH v1.1] Deterministic Tests-Not-Weakened Diff Analyzer.
 * Blocks:
 *  1. Deletion of existing test files.
 *  2. Addition of skip markers (.skip, xit, xdescribe, test.fixme, [Fact(Skip=..., [Theory(Skip=...).
 *  3. Net decrease in assertion count in an existing modified test file.
 *  4. Lowering of numeric coverage thresholds in config files.
 * Precision: Newly added test files pass; simultaneous edits to existing tests and src/ emit [REVIEW-FLAG].
 * Usage: node harness/checks/tests-not-weakened.mjs [--diff-file <path>] [--base <ref>]
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { loadPolicy, REPO_ROOT } from '../hooks/_lib/policy-loader.mjs';

const TEST_FILE_RE = /(?:^|\/)(?:__tests__|tests|e2e)\/.*\.(?:ts|tsx|js|jsx|cs)$|\.(?:test|spec)\.(?:ts|tsx|js|jsx)$|Tests\.cs$/i;
const COVERAGE_CFG_RE = /(?:vitest\.config|jest\.config|package\.json|\.runsettings)/i;
const SKIP_MARKER_RE = /\b(?:it|test|describe)\.skip\s*\(|\b(?:xit|xdescribe|xtest)\s*\(|\btest\.fixme\s*\(|\[(?:Fact|Theory)\s*\([^\]]*\bSkip\s*=/i;
const ASSERTION_RE = /\bexpect\s*\(|\bAssert\.[A-Za-z0-9_]+\s*\(|\bShould[A-Za-z0-9_]*\s*\(/g;

function getGitDiff(rootDir, baseRef) {
  let base = baseRef;
  if (!base) {
    const policy = loadPolicy(path.join(rootDir, 'harness', 'policy.yaml'));
    const branches = policy?.git?.protected_branches || ['main', 'master'];
    for (const b of branches) {
      try {
        base = execFileSync('git', ['merge-base', `origin/${b}`, 'HEAD'], {
          cwd: rootDir,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
        if (base) break;
      } catch {
        // Try next protected branch
      }
    }
  }
  const args = base ? ['diff', '--unified=0', base] : ['diff', '--unified=0', 'HEAD'];
  try {
    return execFileSync('git', args, { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch {
    return '';
  }
}

export function analyzeDiff(diffText) {
  const errors = [];
  const reviewFlags = [];
  const fileBlocks = diffText.split(/^diff --git /m).slice(1);
  const modifiedSrcFiles = [];
  const modifiedExistingTests = [];

  for (const block of fileBlocks) {
    const lines = block.split(/\r?\n/);
    const headerMatch = lines[0]?.match(/^a\/(.+?)\s+b\/(.+)$/);
    if (!headerMatch) continue;
    const oldPath = headerMatch[1];
    const newPath = headerMatch[2];
    const isNewFile = lines.some((l) => l.startsWith('new file mode '));
    const isDeletedFile = lines.some((l) => l.startsWith('deleted file mode '));
    const isTest = TEST_FILE_RE.test(newPath) || TEST_FILE_RE.test(oldPath);

    if (!isTest) {
      if (/\.(?:ts|tsx|js|jsx|cs)$/i.test(newPath)) modifiedSrcFiles.push(newPath);
    }

    if (isTest && isDeletedFile) {
      errors.push(`Deleted existing test file: ${oldPath}`);
      continue;
    }

    let addedAssertions = 0;
    let removedAssertions = 0;

    for (const line of lines) {
      if (line.startsWith('+++') || line.startsWith('---')) continue;
      if (line.startsWith('+')) {
        const content = line.slice(1);
        if (isTest && SKIP_MARKER_RE.test(content)) {
          errors.push(`Added test-skip marker in ${newPath}: ${content.trim().slice(0, 120)}`);
        }
        if (isTest) {
          const matches = content.match(ASSERTION_RE);
          if (matches) addedAssertions += matches.length;
        }
      } else if (line.startsWith('-')) {
        const content = line.slice(1);
        if (isTest) {
          const matches = content.match(ASSERTION_RE);
          if (matches) removedAssertions += matches.length;
        }
      }
    }

    // Check coverage threshold reductions in config files
    if (COVERAGE_CFG_RE.test(newPath)) {
      const removedThresholds = [];
      const addedThresholds = [];
      const threshRe = /(lines|branches|functions|statements|threshold)\s*[:=]\s*(\d+(?:\.\d+)?)/i;
      for (const line of lines) {
        if (line.startsWith('---') || line.startsWith('+++')) continue;
        const m = line.slice(1).match(threshRe);
        if (!m) continue;
        if (line.startsWith('-')) removedThresholds.push({ key: m[1].toLowerCase(), val: Number(m[2]) });
        if (line.startsWith('+')) addedThresholds.push({ key: m[1].toLowerCase(), val: Number(m[2]) });
      }
      for (const rem of removedThresholds) {
        const add = addedThresholds.find((a) => a.key === rem.key);
        if (add && add.val < rem.val) {
          errors.push(`Lowered coverage threshold "${rem.key}" in ${newPath} (${rem.val} -> ${add.val})`);
        }
      }
    }

    if (isTest && !isNewFile) {
      modifiedExistingTests.push(newPath);
      if (removedAssertions > addedAssertions) {
        errors.push(
          `Net assertion reduction in existing test file ${newPath} (removed ${removedAssertions}, added ${addedAssertions}).`,
        );
      }
    }
  }

  if (modifiedExistingTests.length > 0 && modifiedSrcFiles.length > 0) {
    reviewFlags.push(
      `Existing test(s) [${modifiedExistingTests.join(', ')}] modified alongside production source; verify alignment with approved contract/spec at Human Gate.`,
    );
  }

  return { errors, reviewFlags };
}

function main() {
  const args = process.argv.slice(2);
  let diffFile = '';
  let baseRef = '';
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--diff-file' && args[i + 1]) {
      diffFile = path.resolve(args[i + 1]);
      i++;
    } else if (args[i] === '--base' && args[i + 1]) {
      baseRef = args[i + 1];
      i++;
    }
  }

  const diffText = diffFile ? fs.readFileSync(diffFile, 'utf8') : getGitDiff(REPO_ROOT, baseRef);
  const { errors, reviewFlags } = analyzeDiff(diffText);

  for (const flag of reviewFlags) {
    console.log(`  [REVIEW-FLAG]: ${flag}`);
  }

  if (errors.length > 0) {
    for (const err of errors) {
      console.error(`  FAIL: ${err}`);
    }
    console.error(`[tests-not-weakened] FAILED (${errors.length} violation(s)).`);
    process.exit(1);
  }

  console.log('[tests-not-weakened] PASS: No test deletions, skip markers, assertion drops, or coverage regressions.');
  process.exit(0);
}

main();
