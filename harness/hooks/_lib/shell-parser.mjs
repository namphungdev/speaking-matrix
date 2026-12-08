/**
 * Quote-aware compound shell command parser for cross-platform safety inspection.
 * Splits commands across &&, ||, ;, |, &, and newlines while respecting single/double quotes
 * and backslash escapes. Flags unbalanced quotes and extracts $(...) / backtick subshells.
 */

export function parseShellCommand(command) {
  if (typeof command !== 'string') {
    return { ok: false, error: 'Command must be a string', segments: [], subshells: [] };
  }

  const segments = [];
  const subshells = [];
  let current = '';
  let inSingle = false;
  let inDouble = false;
  let escaped = false;

  const flush = () => {
    const trimmed = current.trim();
    if (trimmed.length > 0) {
      segments.push(trimmed);
    }
    current = '';
  };

  for (let i = 0; i < command.length; i++) {
    const ch = command[i];
    const next = command[i + 1] ?? '';

    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }

    if (ch === '\\' && !inSingle) {
      current += ch;
      escaped = true;
      continue;
    }

    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      current += ch;
      continue;
    }

    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      current += ch;
      continue;
    }

    // Extract $(...) command substitutions even inside double quotes
    if (!inSingle && ch === '$' && next === '(') {
      let depth = 1;
      let j = i + 2;
      let inner = '';
      let subSingle = false;
      let subDouble = false;
      while (j < command.length && depth > 0) {
        const sc = command[j];
        if (sc === "'" && !subDouble) subSingle = !subSingle;
        else if (sc === '"' && !subSingle) subDouble = !subDouble;
        else if (!subSingle && !subDouble) {
          if (sc === '(') depth++;
          else if (sc === ')') depth--;
        }
        if (depth > 0) inner += sc;
        j++;
      }
      if (depth !== 0) {
        return { ok: false, error: 'Unbalanced $(...) command substitution', segments, subshells };
      }
      subshells.push(inner);
      current += `$(${inner})`;
      i = j - 1;
      continue;
    }

    // Extract backtick command substitutions outside single quotes
    if (!inSingle && ch === '`') {
      let j = i + 1;
      let inner = '';
      while (j < command.length && command[j] !== '`') {
        inner += command[j];
        j++;
      }
      if (j >= command.length) {
        return { ok: false, error: 'Unbalanced backtick command substitution', segments, subshells };
      }
      subshells.push(inner);
      current += '`' + inner + '`';
      i = j;
      continue;
    }

    if (!inSingle && !inDouble) {
      if ((ch === '&' && next === '&') || (ch === '|' && next === '|')) {
        flush();
        i++;
        continue;
      }
      if (ch === ';' || ch === '|' || ch === '&' || ch === '\n' || ch === '\r') {
        flush();
        continue;
      }
    }

    current += ch;
  }

  if (inSingle || inDouble || escaped) {
    return { ok: false, error: 'Unbalanced quote or trailing escape in command', segments, subshells };
  }

  flush();

  // Recursively parse subshells so nested compound commands are inspected too
  for (const sub of subshells) {
    const nested = parseShellCommand(sub);
    if (!nested.ok) {
      return { ok: false, error: `Unparseable subshell: ${nested.error}`, segments, subshells };
    }
    segments.push(...nested.segments);
  }

  return { ok: true, error: null, segments, subshells };
}

/**
 * Strips single- and double-quoted string literals from a single shell segment
 * so benign echo/log strings do not trigger false positives on command-level regexes.
 */
export function stripQuotedLiterals(segment) {
  let out = '';
  let inSingle = false;
  let inDouble = false;
  let escaped = false;

  for (let i = 0; i < segment.length; i++) {
    const ch = segment[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && !inSingle) {
      escaped = true;
      continue;
    }
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      out += ' ';
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      out += ' ';
      continue;
    }
    if (!inSingle && !inDouble) {
      out += ch;
    }
  }
  return out;
}
