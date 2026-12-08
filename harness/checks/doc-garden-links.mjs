#!/usr/bin/env node
/**
 * Doc-Gardening & Drift Detection Check (AGENT_HARNESS_STANDARD.md §2.4).
 * Verifies:
 *  1. All relative markdown links in root/nested AGENTS.md and markdown files under docs/ resolve on disk.
 *  2. All docs/specs/###-feature/spec.md files contain required YAML frontmatter.
 *  3. Every docs/decisions/NNNN-*.md file (except 0000-template.md) is indexed in docs/decisions/INDEX.md.
 *  4. No stale legacy path references (docs/contracts/, docs/adrs/, docs/design-rules.md) remain in active docs.
 */

import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../hooks/_lib/policy-loader.mjs';

const STALE_PATH_PATTERNS = [
  /docs\/contracts\//,
  /docs\/adrs\//,
  /docs\/design-rules\.md/,
  /docs\/prototypes\//,
];

function walkMarkdown(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkMarkdown(full, out);
    else if (entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

function checkLinksInMarkdown(filePath, rootDir) {
  const errors = [];
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  const linkRe = /\[[^\]]+\]\(([^)\s]+)\)/g;
  let inFence = false;
  const relFile = path.relative(rootDir, filePath).replace(/\\/g, '/');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trimStart().startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    // Check relative markdown links
    let m;
    while ((m = linkRe.exec(line)) !== null) {
      const target = m[1];
      if (/^(?:https?:\/\/|mailto:|#|file:\/\/)/i.test(target)) continue;
      const clean = target.split('#')[0].trim();
      if (!clean || clean.includes('<') || clean.includes('*')) continue;
      const resolved = path.resolve(path.dirname(filePath), clean);
      if (!fs.existsSync(resolved)) {
        errors.push(`${relFile}:${i + 1} Broken relative link -> "${target}"`);
      }
    }

    // Check stale legacy path drift (exclude docs/sop.md if citing examples)
    if (relFile !== 'docs/sop.md') {
      for (const re of STALE_PATH_PATTERNS) {
        if (re.test(line)) {
          errors.push(`${relFile}:${i + 1} Stale legacy path reference matching ${re}`);
        }
      }
    }
  }
  return errors;
}

function checkSpecsFrontmatter(rootDir) {
  const errors = [];
  const specsDir = path.join(rootDir, 'docs', 'specs');
  if (!fs.existsSync(specsDir)) return errors;

  for (const entry of fs.readdirSync(specsDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === '_shared') continue;
    const specFile = path.join(specsDir, entry.name, 'spec.md');
    if (!fs.existsSync(specFile)) continue;
    const raw = fs.readFileSync(specFile, 'utf8');
    const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fm) {
      errors.push(`docs/specs/${entry.name}/spec.md missing YAML frontmatter.`);
      continue;
    }
    for (const field of ['feature', 'version', 'last_updated', 'status']) {
      if (!new RegExp(`^\\s*${field}\\s*:`, 'm').test(fm[1])) {
        errors.push(`docs/specs/${entry.name}/spec.md frontmatter missing required field "${field}".`);
      }
    }
  }
  return errors;
}

function checkAdrIndexSync(rootDir) {
  const errors = [];
  const decisionsDir = path.join(rootDir, 'docs', 'decisions');
  const indexPath = path.join(decisionsDir, 'INDEX.md');
  if (!fs.existsSync(indexPath)) {
    return ['Missing docs/decisions/INDEX.md'];
  }
  const indexContent = fs.readFileSync(indexPath, 'utf8');
  for (const entry of fs.readdirSync(decisionsDir)) {
    if (!/^\d{4}-.*\.md$/.test(entry) || entry === '0000-template.md') continue;
    if (!indexContent.includes(entry)) {
      errors.push(`ADR "docs/decisions/${entry}" is not listed in docs/decisions/INDEX.md.`);
    }
  }
  return errors;
}

function main() {
  const mdFiles = [
    path.join(REPO_ROOT, 'AGENTS.md'),
    path.join(REPO_ROOT, 'apps', 'web', 'AGENTS.md'),
    path.join(REPO_ROOT, 'services', 'api', 'AGENTS.md'),
    ...walkMarkdown(path.join(REPO_ROOT, 'docs')),
  ].filter((f) => fs.existsSync(f));

  const errors = [];
  for (const f of mdFiles) {
    errors.push(...checkLinksInMarkdown(f, REPO_ROOT));
  }
  errors.push(...checkSpecsFrontmatter(REPO_ROOT));
  errors.push(...checkAdrIndexSync(REPO_ROOT));

  if (errors.length > 0) {
    for (const e of errors) console.error(`  FAIL: ${e}`);
    console.error(`[doc-garden-links] FAILED (${errors.length} issue(s) across ${mdFiles.length} doc(s)).`);
    process.exit(1);
  }

  console.log(`[doc-garden-links] PASS: Verified ${mdFiles.length} markdown doc(s), ADR INDEX sync, and 0 broken/stale links.`);
  process.exit(0);
}

main();
