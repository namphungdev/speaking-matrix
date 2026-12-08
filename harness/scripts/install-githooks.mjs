#!/usr/bin/env node
/**
 * Idempotently configures Git to use repository-managed .githooks/.
 */

import { execFileSync } from 'node:child_process';
import { REPO_ROOT } from '../hooks/_lib/policy-loader.mjs';

execFileSync('git', ['config', 'core.hooksPath', '.githooks'], { cwd: REPO_ROOT, stdio: 'inherit' });
const configured = execFileSync('git', ['config', '--get', 'core.hooksPath'], {
  cwd: REPO_ROOT,
  encoding: 'utf8',
}).trim();

console.log(`[install-githooks] Configured git core.hooksPath = ${configured}`);
