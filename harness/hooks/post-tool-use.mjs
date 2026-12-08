#!/usr/bin/env node
/**
 * Layer 2 PostToolUse Hook (AGENT_HARNESS_STANDARD.md §1.2, §1.7)
 * 1. Auto-formats edited TS/JS/CSS/CS files using local repo formatters.
 * 2. Scans tool output payloads for leaked secrets and flags/redacts them.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { installFailClosedHandlers } from './_lib/fail-closed.mjs';
import { REPO_ROOT } from './_lib/policy-loader.mjs';
import { containsSecret, maskSecrets } from './_lib/secret-masker.mjs';

installFailClosedHandlers('post-tool-use');

const JS_CSS_EXTS = new Set(['.js', '.jsx', '.ts', '.tsx', '.css']);

function main() {
  let raw = '';
  try {
    raw = fs.readFileSync(0, 'utf8');
  } catch {
    process.exit(0);
  }
  if (!raw || !raw.trim()) process.exit(0);

  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    console.error('[post-tool-use] Warning: malformed JSON payload.');
    process.exit(0);
  }

  // Check outbound tool output for secret leaks
  const outputText = typeof payload.tool_output === 'string' ? payload.tool_output : '';
  if (outputText && containsSecret(outputText)) {
    console.error('[post-tool-use] SECURITY ALERT: Potential secret detected in tool output (masked):');
    console.error(maskSecrets(outputText).slice(0, 300));
  }

  const input = payload.tool_input || payload.toolInput || {};
  const filePath = input.file_path || input.path || input.Path || input.TargetFile;
  if (!filePath || typeof filePath !== 'string') process.exit(0);

  const absPath = path.isAbsolute(filePath) ? filePath : path.resolve(REPO_ROOT, filePath);
  if (!fs.existsSync(absPath)) process.exit(0);

  const ext = path.extname(absPath).toLowerCase();
  if (ext === '.cs') {
    const apiDir = path.join(REPO_ROOT, 'services', 'api', 'SpeakingMatrix');
    if (fs.existsSync(path.join(apiDir, 'SpeakingMatrix.sln'))) {
      const rel = path.relative(apiDir, absPath);
      spawnSync('dotnet', ['format', 'SpeakingMatrix.sln', '--include', rel, '--verbosity', 'quiet'], {
        cwd: apiDir,
        stdio: 'ignore',
      });
    }
  } else if (JS_CSS_EXTS.has(ext)) {
    const webDir = path.join(REPO_ROOT, 'apps', 'web');
    const prettierBin = path.join(webDir, 'node_modules', 'prettier', 'bin', 'prettier.cjs');
    if (fs.existsSync(prettierBin)) {
      spawnSync(process.execPath, [prettierBin, '--write', absPath], {
        cwd: webDir,
        stdio: 'ignore',
      });
    }
  }

  process.exit(0);
}

main();
