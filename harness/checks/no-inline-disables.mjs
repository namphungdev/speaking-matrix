#!/usr/bin/env node
/**
 * [BS-1] Deterministic Zero Inline Lint/Type/Compiler Suppression Scanner.
 * Scans production source trees (and optionally a provided file/dir via --target).
 */

import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../hooks/_lib/policy-loader.mjs';

const CODE_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.cs', '.py', '.go']);
const SKIP_DIRS = new Set(['node_modules', 'bin', 'obj', 'dist', '.git', '.vs', 'Migrations']);

const SUPPRESSION_PATTERNS = [
  { name: 'eslint-disable', re: /\beslint-disable(?:-next-line|-line)?\b/ },
  { name: '@ts-ignore', re: /@ts-ignore\b/ },
  { name: '@ts-expect-error', re: /@ts-expect-error\b/ },
  { name: '#pragma warning disable', re: /#pragma\s+warning\s+disable\b/i },
  { name: 'SuppressMessage', re: /\[SuppressMessage\b/ },
  { name: '// nolint', re: /\/\/\s*nolint\b/i },
  { name: '# noqa', re: /#\s*noqa\b/i },
  { name: 'biome-ignore', re: /\bbiome-ignore\b/ },
];

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  const stat = fs.statSync(dir);
  if (stat.isFile()) {
    out.push(dir);
    return out;
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walkFiles(path.join(dir, entry.name), out);
    } else if (CODE_EXTS.has(path.extname(entry.name).toLowerCase())) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

function scanFile(filePath, rootDir) {
  const hits = [];
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    for (const { name, re } of SUPPRESSION_PATTERNS) {
      if (re.test(lines[i])) {
        hits.push(`${path.relative(rootDir, filePath).replace(/\\/g, '/')}:${i + 1} (${name})`);
      }
    }
  }
  return hits;
}

function main() {
  const args = process.argv.slice(2);
  let targets = [];
  let rootDir = REPO_ROOT;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--target' && args[i + 1]) {
      targets.push(path.resolve(args[i + 1]));
      i++;
    } else if (args[i] === '--root' && args[i + 1]) {
      rootDir = path.resolve(args[i + 1]);
      i++;
    }
  }

  if (targets.length === 0) {
    targets = [
      path.join(rootDir, 'apps', 'web', 'src'),
      path.join(rootDir, 'services', 'api', 'SpeakingMatrix', 'src'),
      path.join(rootDir, 'services', 'api', 'SpeakingMatrix', 'tests'),
    ];
  }

  const files = [];
  for (const t of targets) {
    walkFiles(t, files);
  }

  const violations = [];
  for (const f of files) {
    violations.push(...scanFile(f, rootDir));
  }

  if (violations.length > 0) {
    for (const v of violations) {
      console.error(`  FAIL [BS-1]: Inline suppression detected at ${v}`);
    }
    console.error(`[no-inline-disables] FAILED (${violations.length} violation(s)).`);
    process.exit(1);
  }

  console.log(`[no-inline-disables] PASS: Scanned ${files.length} source file(s), 0 inline suppressions.`);
  process.exit(0);
}

main();
