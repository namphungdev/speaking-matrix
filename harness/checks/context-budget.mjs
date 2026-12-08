#!/usr/bin/env node
/**
 * Context Budget & Root Adapter Auditor (AGENT_HARNESS_STANDARD.md §2.2, §4.2).
 * Verifies:
 *  - Root AGENTS.md <= max_root_agents_lines (150)
 *  - CLAUDE.md === "@AGENTS.md"
 *  - Total initial bootstrap (AGENTS.md + CLAUDE.md + docs/decisions/INDEX.md + Tier 1 skill metadata) < 32 KiB
 */

import fs from 'node:fs';
import path from 'node:path';
import { loadPolicy, REPO_ROOT } from '../hooks/_lib/policy-loader.mjs';

function extractTier1MetadataBytes(skillsDir) {
  if (!fs.existsSync(skillsDir)) return { count: 0, bytes: 0 };
  const dirs = fs.readdirSync(skillsDir, { withFileTypes: true }).filter((d) => d.isDirectory());
  let total = 0;
  let count = 0;

  for (const d of dirs) {
    const skillMd = path.join(skillsDir, d.name, 'SKILL.md');
    if (!fs.existsSync(skillMd)) continue;
    const raw = fs.readFileSync(skillMd, 'utf8');
    const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (fm) {
      total += Buffer.byteLength(fm[1], 'utf8');
      count++;
    }
  }
  return { count, bytes: total };
}

function main() {
  const policy = loadPolicy(path.join(REPO_ROOT, 'harness', 'policy.yaml'));
  const maxLines = policy?.context_budget?.max_root_agents_lines || 150;
  const maxBytes = policy?.context_budget?.max_bootstrap_bytes || 32768;
  const errors = [];

  const agentsPath = path.join(REPO_ROOT, 'AGENTS.md');
  const claudePath = path.join(REPO_ROOT, 'CLAUDE.md');
  const adrIndexPath = path.join(REPO_ROOT, 'docs', 'decisions', 'INDEX.md');
  const skillsDir = path.join(REPO_ROOT, '.agents', 'skills');

  const agentsContent = fs.existsSync(agentsPath) ? fs.readFileSync(agentsPath, 'utf8') : '';
  const agentsLines = agentsContent ? agentsContent.split(/\r?\n/).length : 0;
  const agentsBytes = Buffer.byteLength(agentsContent, 'utf8');

  if (!agentsContent) errors.push('Missing root AGENTS.md.');
  if (agentsLines > maxLines) {
    errors.push(`Root AGENTS.md has ${agentsLines} lines (max ${maxLines}).`);
  }

  const claudeContent = fs.existsSync(claudePath) ? fs.readFileSync(claudePath, 'utf8') : '';
  const claudeBytes = Buffer.byteLength(claudeContent, 'utf8');
  if (claudeContent.trim() !== '@AGENTS.md') {
    errors.push(`CLAUDE.md must contain only "@AGENTS.md" (actual trimmed: "${claudeContent.trim().slice(0, 60)}").`);
  }

  const adrIndexContent = fs.existsSync(adrIndexPath) ? fs.readFileSync(adrIndexPath, 'utf8') : '';
  const adrIndexBytes = Buffer.byteLength(adrIndexContent, 'utf8');

  const tier1 = extractTier1MetadataBytes(skillsDir);
  const totalBytes = agentsBytes + claudeBytes + adrIndexBytes + tier1.bytes;
  const totalKiB = (totalBytes / 1024).toFixed(2);
  const pct = ((totalBytes / maxBytes) * 100).toFixed(1);

  console.log(`[context-budget] Root AGENTS.md       : ${agentsLines}/${maxLines} lines (${agentsBytes} B)`);
  console.log(`[context-budget] CLAUDE.md            : ${claudeBytes} B`);
  console.log(`[context-budget] docs/decisions/INDEX : ${adrIndexBytes} B`);
  console.log(`[context-budget] Tier 1 Skills (${tier1.count})   : ${tier1.bytes} B`);
  console.log(`[context-budget] TOTAL BOOTSTRAP      : ${totalBytes} B (${totalKiB} KiB / 32.00 KiB = ${pct}%)`);

  if (totalBytes >= maxBytes) {
    errors.push(`Total initial context bootstrap ${totalBytes} B exceeds 32 KiB (${maxBytes} B) budget.`);
  }

  if (errors.length > 0) {
    for (const e of errors) console.error(`  FAIL: ${e}`);
    process.exit(1);
  }

  console.log('[context-budget] PASS: Context budget and thin adapter pointers within limits.');
  process.exit(0);
}

main();
