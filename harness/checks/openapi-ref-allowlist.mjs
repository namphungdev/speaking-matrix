#!/usr/bin/env node
/**
 * Contract $ref Allowlist Verifier (docs/sop.md §5.5).
 * Allowed: Internal refs (#/...) and relative local refs strictly inside contracts/.
 * Forbidden: http://, https://, file://, absolute paths, and parent path traversal escaping contracts/.
 * Usage: node harness/checks/openapi-ref-allowlist.mjs [--contracts-dir <path>]
 */

import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../hooks/_lib/policy-loader.mjs';

function walkContracts(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkContracts(full, out);
    else if (/\.(?:ya?ml|json)$/i.test(entry.name)) out.push(full);
  }
  return out;
}

function validateRefsInFile(filePath, contractsRoot) {
  const errors = [];
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  const refRe = /["']?\$ref["']?\s*:\s*["']([^"']+)["']|\$ref\s*:\s*([^\s#][^\s]*)/;

  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(refRe);
    if (!m) continue;
    const refVal = (m[1] || m[2] || '').trim();
    if (!refVal) continue;
    if (refVal.startsWith('#/')) continue;

    const relFile = path.relative(contractsRoot, filePath).replace(/\\/g, '/');
    if (/^(?:https?:|ftp:|file:)/i.test(refVal)) {
      errors.push(`${relFile}:${i + 1} Forbidden remote/URI $ref "${refVal}"`);
      continue;
    }

    const filePart = refVal.split('#')[0];
    if (path.isAbsolute(filePart) || /^[A-Za-z]:[\\/]/.test(filePart)) {
      errors.push(`${relFile}:${i + 1} Forbidden absolute $ref "${refVal}"`);
      continue;
    }

    const resolved = path.resolve(path.dirname(filePath), filePart);
    const relToRoot = path.relative(contractsRoot, resolved).replace(/\\/g, '/');
    if (relToRoot.startsWith('..') || path.isAbsolute(relToRoot)) {
      errors.push(`${relFile}:${i + 1} Forbidden parent-traversal $ref "${refVal}" escapes contracts/`);
    }
  }
  return errors;
}

function main() {
  const args = process.argv.slice(2);
  let contractsDir = path.join(REPO_ROOT, 'contracts');
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--contracts-dir' && args[i + 1]) {
      contractsDir = path.resolve(args[i + 1]);
      i++;
    }
  }

  const files = walkContracts(contractsDir);
  if (files.length === 0) {
    console.error(`[openapi-ref-allowlist] FAIL: No contract files found in ${contractsDir}`);
    process.exit(1);
  }

  const errors = [];
  for (const f of files) {
    errors.push(...validateRefsInFile(f, contractsDir));
  }

  if (errors.length > 0) {
    for (const e of errors) console.error(`  FAIL: ${e}`);
    console.error(`[openapi-ref-allowlist] FAILED (${errors.length} violation(s)).`);
    process.exit(1);
  }

  console.log(`[openapi-ref-allowlist] PASS: Verified ${files.length} contract file(s) with 0 forbidden $ref entries.`);
  process.exit(0);
}

main();
