import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
export const POLICY_PATH = path.join(REPO_ROOT, 'harness', 'policy.yaml');

/**
 * Minimal deterministic YAML subset loader for harness/policy.yaml (zero external dependencies).
 * Supports nested sections, string/number/boolean scalars, and indented `- item` lists.
 */
export function loadPolicy(policyPath = POLICY_PATH) {
  const raw = fs.readFileSync(policyPath, 'utf8');
  const lines = raw.split(/\r?\n/);
  const root = {};
  const stack = [{ indent: -1, container: root }];

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    if (!line.trim() || line.trim().startsWith('#')) continue;

    const indent = line.match(/^ */)[0].length;
    const trimmed = line.trim();

    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) {
      stack.pop();
    }
    const parent = stack[stack.length - 1].container;

    if (trimmed.startsWith('- ')) {
      const value = parseScalar(trimmed.slice(2).trim());
      if (!Array.isArray(parent)) {
        throw new Error(`Invalid YAML list item at line ${idx + 1} in ${policyPath}`);
      }
      parent.push(value);
      continue;
    }

    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) {
      throw new Error(`Invalid YAML entry at line ${idx + 1} in ${policyPath}`);
    }
    const key = trimmed.slice(0, colonIdx).trim();
    const rest = trimmed.slice(colonIdx + 1).trim();

    if (rest === '') {
      // Peek next non-empty non-comment line to decide object vs array
      let nextContainer = {};
      for (let j = idx + 1; j < lines.length; j++) {
        const nextTrim = lines[j].trim();
        if (!nextTrim || nextTrim.startsWith('#')) continue;
        if (nextTrim.startsWith('- ')) nextContainer = [];
        break;
      }
      parent[key] = nextContainer;
      stack.push({ indent, container: nextContainer });
    } else {
      parent[key] = parseScalar(rest);
    }
  }

  return root;
}

function parseScalar(raw) {
  const unquoted =
    (raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))
      ? raw.slice(1, -1)
      : raw;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  if (raw === 'null') return null;
  if (/^-?\d+$/.test(raw)) return Number.parseInt(raw, 10);
  return unquoted;
}

export function normalizeRepoRelPath(candidate, rootDir = REPO_ROOT) {
  if (!candidate || typeof candidate !== 'string') return '';
  const cleaned = candidate.trim().replace(/^["']|["']$/g, '');
  const abs = path.isAbsolute(cleaned) ? path.normalize(cleaned) : path.resolve(rootDir, cleaned);
  const rel = path.relative(rootDir, abs).replace(/\\/g, '/');
  return rel;
}

export function matchesGlob(relPath, pattern) {
  const normPath = relPath.replace(/\\/g, '/').replace(/^\.\//, '');
  const normPattern = pattern.replace(/\\/g, '/').replace(/^\.\//, '');

  if (normPattern.endsWith('/**')) {
    const prefix = normPattern.slice(0, -3);
    return normPath === prefix || normPath.startsWith(`${prefix}/`);
  }
  if (normPattern.includes('*')) {
    const escaped = normPattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*');
    return new RegExp(`^${escaped}$`, 'i').test(normPath);
  }
  return normPath.toLowerCase() === normPattern.toLowerCase();
}

/**
 * Checks whether an existing ADR file on disk has YAML frontmatter `status: accepted`.
 */
export function isExistingAcceptedAdr(absPath) {
  if (!fs.existsSync(absPath)) return false;
  try {
    const content = fs.readFileSync(absPath, 'utf8');
    const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fmMatch) return false;
    return /^\s*status\s*:\s*["']?accepted["']?\s*$/im.test(fmMatch[1]);
  } catch {
    // Fail-closed: if we cannot read an existing ADR to verify status, treat as protected
    return true;
  }
}
