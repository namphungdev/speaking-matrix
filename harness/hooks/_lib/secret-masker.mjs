/**
 * Fail-closed outbound secret-masking filter (AGENT_HARNESS_STANDARD.md §1.7).
 */

const SECRET_PATTERNS = [
  /(Password|Pwd)\s*=\s*[^;\s"']+/gi,
  /(Jwt__AccessKey|Jwt__RefreshKey|AccessKey|RefreshKey)\s*[:=]\s*["']?[A-Za-z0-9_\-+=/.]{12,}["']?/gi,
  /\bsk-[A-Za-z0-9]{20,}\b/g,
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g,
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
];

export function maskSecrets(text) {
  if (typeof text !== 'string' || !text) return '';
  let masked = text;
  for (const re of SECRET_PATTERNS) {
    masked = masked.replace(re, '[REDACTED_SECRET]');
  }
  return masked;
}

export function containsSecret(text) {
  if (typeof text !== 'string' || !text) return false;
  for (const re of SECRET_PATTERNS) {
    re.lastIndex = 0;
    if (re.test(text)) return true;
  }
  return false;
}
