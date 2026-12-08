#!/usr/bin/env node
/**
 * Windows-safe multi-tool skill adapter mirror (no symlinks required).
 * Mirrors canonical `.agents/skills/np-*` into `.claude/skills/` and `.cline/skills/`
 * using LF-normalized SHA-256 manifests.
 * Usage:
 *   node harness/scripts/sync-adapters.mjs --sync
 *   node harness/scripts/sync-adapters.mjs --check
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { REPO_ROOT } from '../hooks/_lib/policy-loader.mjs';

const SOURCE_DIR = path.join(REPO_ROOT, '.agents', 'skills');
const TARGETS = [
  path.join(REPO_ROOT, '.claude', 'skills'),
  path.join(REPO_ROOT, '.cline', 'skills'),
];

function collectSkillFiles(baseDir) {
  const map = new Map();
  if (!fs.existsSync(baseDir)) return map;

  const skillDirs = fs
    .readdirSync(baseDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name.startsWith('np-'))
    .map((d) => d.name)
    .sort();

  const walk = (dir, relPrefix) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(dir, entry.name);
      const rel = `${relPrefix}/${entry.name}`;
      if (entry.isDirectory()) {
        walk(full, rel);
      } else if (entry.isFile()) {
        const raw = fs.readFileSync(full);
        const normalized = raw.toString('utf8').replace(/\r\n/g, '\n');
        const hash = crypto.createHash('sha256').update(normalized, 'utf8').digest('hex');
        map.set(rel, { full, normalized, hash });
      }
    }
  };

  for (const name of skillDirs) {
    walk(path.join(baseDir, name), name);
  }
  return map;
}

function syncTarget(targetDir, sourceMap) {
  fs.mkdirSync(targetDir, { recursive: true });

  // Remove stale np-* directories in target
  for (const entry of fs.readdirSync(targetDir, { withFileTypes: true })) {
    if (entry.isDirectory() && entry.name.startsWith('np-')) {
      fs.rmSync(path.join(targetDir, entry.name), { recursive: true, force: true });
    }
  }

  const manifestFiles = {};
  for (const [rel, item] of sourceMap.entries()) {
    const dest = path.join(targetDir, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, item.normalized, 'utf8');
    manifestFiles[rel] = item.hash;
  }

  const combinedHash = crypto
    .createHash('sha256')
    .update(JSON.stringify(manifestFiles))
    .digest('hex');

  fs.writeFileSync(
    path.join(targetDir, '.sync-manifest.json'),
    JSON.stringify({ generator: 'harness/scripts/sync-adapters.mjs', sourceHash: combinedHash, files: manifestFiles }, null, 2) + '\n',
    'utf8',
  );
}

function checkTarget(targetDir, sourceMap) {
  const errors = [];
  if (!fs.existsSync(targetDir)) {
    return [`Missing target mirror directory ${path.relative(REPO_ROOT, targetDir)}`];
  }
  const targetMap = collectSkillFiles(targetDir);

  for (const [rel, item] of sourceMap.entries()) {
    const tItem = targetMap.get(rel);
    if (!tItem) {
      errors.push(`Missing mirrored file ${path.relative(REPO_ROOT, targetDir)}/${rel}`);
    } else if (tItem.hash !== item.hash) {
      errors.push(`Hash drift in mirrored file ${path.relative(REPO_ROOT, targetDir)}/${rel}`);
    }
  }
  for (const rel of targetMap.keys()) {
    if (!sourceMap.has(rel)) {
      errors.push(`Stale extra file in mirror ${path.relative(REPO_ROOT, targetDir)}/${rel}`);
    }
  }
  return errors;
}

function main() {
  const mode = process.argv.includes('--check') ? 'check' : 'sync';
  const sourceMap = collectSkillFiles(SOURCE_DIR);

  if (mode === 'sync') {
    for (const target of TARGETS) {
      syncTarget(target, sourceMap);
      console.log(`[sync-adapters] Synced ${sourceMap.size} file(s) -> ${path.relative(REPO_ROOT, target).replace(/\\/g, '/')}`);
    }
    process.exit(0);
  }

  const errors = [];
  for (const target of TARGETS) {
    if (!fs.existsSync(target)) continue;
    errors.push(...checkTarget(target, sourceMap));
  }

  if (errors.length > 0) {
    for (const e of errors) console.error(`  FAIL: ${e}`);
    console.error('[sync-adapters] Run "node harness/scripts/sync-adapters.mjs --sync" to resync adapters.');
    process.exit(1);
  }

  console.log(`[sync-adapters] PASS: Adapter mirrors match canonical .agents/skills/ (${sourceMap.size} file(s)).`);
  process.exit(0);
}

main();
