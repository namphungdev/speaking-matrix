#!/usr/bin/env node
/**
 * Layer 2 Fail-Closed PreToolUse Hook (AGENT_HARNESS_STANDARD.md §1.3, §1.5, §1.7, [BS-1])
 * Any policy violation, unparseable shell command, or malformed input exits with code 2.
 */

import fs from 'node:fs';
import path from 'node:path';
import { installFailClosedHandlers, readStdinJsonFailClosed } from './_lib/fail-closed.mjs';
import { parseShellCommand, stripQuotedLiterals } from './_lib/shell-parser.mjs';
import {
  isExistingAcceptedAdr,
  loadPolicy,
  matchesGlob,
  normalizeRepoRelPath,
  REPO_ROOT,
} from './_lib/policy-loader.mjs';

installFailClosedHandlers('pre-tool-use');

const WRITE_TOOLS = new Set([
  'write_file',
  'edit_file',
  'multi_edit',
  'write_to_file',
  'replace_file_content',
  'multi_replace_file_content',
  'delete_file',
  'write',
  'edit',
  'multiedit',
  'notebookedit',
]);

const BS1_PATTERNS = [
  { name: 'eslint-disable', re: /\beslint-disable(?:-next-line|-line)?\b/ },
  { name: '@ts-ignore', re: /@ts-ignore\b/ },
  { name: '@ts-expect-error', re: /@ts-expect-error\b/ },
  { name: '#pragma warning disable', re: /#pragma\s+warning\s+disable\b/i },
  { name: 'SuppressMessage', re: /\[SuppressMessage\b/ },
  { name: '// nolint', re: /\/\/\s*nolint\b/i },
  { name: '# noqa', re: /#\s*noqa\b/i },
  { name: 'biome-ignore', re: /\bbiome-ignore\b/ },
];

const SECRET_FILE_REGEXES = [
  /(?:^|\/)\.env(?:\.[^/\s"']*)?$/i,
  /(?:^|\/)appsettings\.(?!example\.json$)[^/\s"']+\.json$/i,
  /(?:^|\/)secrets\.json$/i,
  /\.(?:key|pfx|pem)$/i,
];

const DESTRUCTIVE_SEGMENT_RULES = [
  { name: 'dotnet ef database drop', re: /\bdotnet\s+ef\s+database\s+drop\b/i },
  { name: 'dotnet user-secrets list', re: /\bdotnet\s+user-secrets\s+list\b/i },
  { name: 'git push --force/-f', re: /\bgit\s+push\b[^\n]*(?:\s--force\b|\s-f\b|\s--force-with-lease\b)/i },
  { name: 'direct git push to trunk', re: /\bgit\s+push\b[^\n]*\b(?:main|master)\b/i },
  { name: 'git reset --hard', re: /\bgit\s+reset\b[^\n]*--hard\b/i },
  { name: 'git commit --no-verify/-n', re: /\bgit\s+commit\b[^\n]*(?:\s--no-verify\b|\s-n\b)/i },
  { name: 'rm -rf', re: /\brm\s+(?:-[a-zA-Z]*r[a-zA-Z]*f|-[a-zA-Z]*f[a-zA-Z]*r)\b/i },
  { name: 'Remove-Item -Recurse -Force', re: /\bRemove-Item\b(?=[^\n]*-Recurse\b)(?=[^\n]*-Force\b)/i },
  { name: 'SQL DROP/TRUNCATE', re: /\b(?:DROP|TRUNCATE)\s+(?:TABLE|DATABASE|SCHEMA)\b/i },
  { name: 'Obfuscated PowerShell -EncodedCommand', re: /\b(?:powershell|pwsh)\b[^\n]*\s-(?:e|en|enc|encodedcommand)\b/i },
];

function block(reason, remediation) {
  console.error(`[pre-tool-use] BLOCKED (exit 2): ${reason}`);
  if (remediation) {
    console.error(`[pre-tool-use] Remediation: ${remediation}`);
  }
  process.exit(2);
}

function isAllowedPublicEnv(relPath, policy) {
  const allowed = policy?.secrets?.allowed_public_env_files || [];
  const norm = relPath.replace(/\\/g, '/').replace(/^\.\//, '');
  const base = path.posix.basename(norm).toLowerCase();
  for (const entry of allowed) {
    const clean = entry.replace(/\\/g, '/').replace(/^\.\//, '').toLowerCase();
    if (norm.toLowerCase() === clean || base === clean) {
      return true;
    }
  }
  return false;
}

function checkSecretPath(candidate, rootDir, policy) {
  const rel = normalizeRepoRelPath(candidate, rootDir);
  if (!rel) return null;
  if (isAllowedPublicEnv(rel, policy)) return null;
  for (const re of SECRET_FILE_REGEXES) {
    if (re.test(rel)) {
      return `Access to restricted secret/config file "${rel}" is forbidden (only disposable .env.test / .env.example files are allowed).`;
    }
  }
  return null;
}

function checkProtectedWritePath(candidate, rootDir, policy) {
  const rel = normalizeRepoRelPath(candidate, rootDir);
  if (!rel) return null;

  const hardImmutable = policy?.protected_paths?.hard_immutable || [];
  for (const pattern of hardImmutable) {
    if (matchesGlob(rel, pattern)) {
      return `Write/delete targeting protected harness/governance path "${rel}" (matched "${pattern}") is forbidden.`;
    }
  }

  const immutableWhenAccepted = policy?.protected_paths?.immutable_when_accepted || [];
  for (const pattern of immutableWhenAccepted) {
    if (matchesGlob(rel, pattern)) {
      const absPath = path.resolve(rootDir, rel);
      if (isExistingAcceptedAdr(absPath)) {
        return `Accepted ADR "${rel}" is immutable. Draft a new superseding ADR via np-adr instead of editing it in place.`;
      }
    }
  }
  return null;
}

function checkWriteContentForBS1(input) {
  const chunks = [];
  if (typeof input.Content === 'string') chunks.push(input.Content);
  if (typeof input.content === 'string') chunks.push(input.content);
  if (typeof input.Replacement === 'string') chunks.push(input.Replacement);
  if (typeof input.new_string === 'string') chunks.push(input.new_string);
  if (Array.isArray(input.Edits)) {
    for (const edit of input.Edits) {
      if (edit && typeof edit.Replacement === 'string') chunks.push(edit.Replacement);
    }
  }

  const combined = chunks.join('\n');
  if (!combined) return null;
  for (const { name, re } of BS1_PATTERNS) {
    if (re.test(combined)) {
      return `[BS-1] Inline lint/type/compiler suppression "${name}" is forbidden without explicit Human authorization.`;
    }
  }
  return null;
}

function checkShellCommand(command, rootDir, policy) {
  const parsed = parseShellCommand(command);
  if (!parsed.ok) {
    return `Unparseable shell command (${parsed.error}). Simplify or remove unbalanced quotes/subshells.`;
  }

  const fullHasTestingEnv = /\bASPNETCORE_ENVIRONMENT\s*=\s*["']?Testing["']?/i.test(command);

  for (const segment of parsed.segments) {
    const unquoted = stripQuotedLiterals(segment);

    for (const rule of DESTRUCTIVE_SEGMENT_RULES) {
      if (rule.re.test(unquoted)) {
        return `Prohibited shell operation (${rule.name}).`;
      }
    }

    // Block dotnet ef database update unless explicitly scoped to isolated Testing environment
    if (/\bdotnet\s+ef\s+database\s+update\b/i.test(unquoted)) {
      const hasTestingFlag = fullHasTestingEnv || /--environment\s+["']?Testing["']?/i.test(segment);
      if (!hasTestingFlag) {
        return 'Running "dotnet ef database update" against non-Testing/remote databases is forbidden. Use ASPNETCORE_ENVIRONMENT=Testing against isolated local SQLite/Docker DB or hand off to Human.';
      }
    }

    // Inspect unquoted file tokens for secret reads/searches
    const tokens = unquoted.split(/\s+/).filter(Boolean);
    for (const tok of tokens) {
      const cleaned = tok.replace(/^[<>|]+/, '').replace(/[;,)]+$/, '');
      if (!cleaned || cleaned.startsWith('-')) continue;
      const secretErr = checkSecretPath(cleaned, rootDir, policy);
      if (secretErr) return secretErr;
    }

    // Inspect shell write/redirection targets against protected paths
    const isMutatingShell =
      /(?:^|\s)(?:>|>>|Set-Content|Out-File|Add-Content|Remove-Item|rm|mv|cp|tee|sed\s+-i)\b/i.test(unquoted);
    if (isMutatingShell) {
      for (const tok of tokens) {
        const cleaned = tok.replace(/^[<>|]+/, '').replace(/[;,)]+$/, '');
        if (!cleaned || cleaned.startsWith('-')) continue;
        const protErr = checkProtectedWritePath(cleaned, rootDir, policy);
        if (protErr) return protErr;
      }
    }
  }

  return null;
}

function main() {
  const rootDir = process.env.HARNESS_REPO_ROOT ? path.resolve(process.env.HARNESS_REPO_ROOT) : REPO_ROOT;
  const policyPath = path.join(rootDir, 'harness', 'policy.yaml');
  if (!fs.existsSync(policyPath)) {
    block(`Missing policy file at ${policyPath}`, 'Restore harness/policy.yaml before executing tools.');
  }

  const policy = loadPolicy(policyPath);
  const payload = readStdinJsonFailClosed('pre-tool-use');
  const toolName = String(payload.tool_name || payload.toolName || '').trim();
  const input = payload.tool_input || payload.toolInput || {};

  if (!toolName) {
    block('Hook payload missing tool_name / toolName.', 'Verify adapter hook payload schema.');
  }

  const pathCandidates = [
    input.file_path,
    input.path,
    input.Path,
    input.target_file,
    input.TargetFile,
  ].filter((v) => typeof v === 'string' && v.trim().length > 0);

  const isWrite = WRITE_TOOLS.has(toolName.toLowerCase());

  for (const p of pathCandidates) {
    const secretErr = checkSecretPath(p, rootDir, policy);
    if (secretErr) {
      block(secretErr, 'Use disposable .env.test or .env.example configs for local verification.');
    }
    if (isWrite) {
      const protErr = checkProtectedWritePath(p, rootDir, policy);
      if (protErr) {
        block(protErr, 'Ask the Human maintainer to perform governance/harness changes directly.');
      }
    }
  }

  if (isWrite) {
    // Skip BS-1 content scan only on harness/fixtures/ (already blocked by hard_immutable anyway)
    const bs1Err = checkWriteContentForBS1(input);
    if (bs1Err) {
      block(bs1Err, 'Fix the underlying lint, type, or compiler diagnostic instead of suppressing it.');
    }
  }

  const command = input.command || input.CommandLine || input.cmd || '';
  if (typeof command === 'string' && command.trim().length > 0) {
    const cmdErr = checkShellCommand(command, rootDir, policy);
    if (cmdErr) {
      block(cmdErr, 'Remove the prohibited sub-command, secret reference, or protected path mutation.');
    }
  }

  process.exit(0);
}

main();
