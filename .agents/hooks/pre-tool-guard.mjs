import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');
const LOG_DIR = path.join(ROOT_DIR, '.agents', '.logs');
const LOG_FILE = path.join(LOG_DIR, 'harness.log');

function logBlock(toolName, reason, detail) {
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    const ts = new Date().toISOString();
    const safeDetail = String(detail ?? '').replace(/\s+/g, ' ').slice(0, 240);
    const line = `${ts} [BLOCK] tool=${toolName} reason="${reason}" detail="${safeDetail}"\n`;
    fs.appendFileSync(LOG_FILE, line, 'utf8');
  } catch {
    // Best-effort logging
  }
}

const PUBLIC_ENV_ALLOWLIST = /(?:^|[\\/])\.env\.(?:example|development|test)$/i;

const SECRET_FILE_PATTERNS = [
  /(?:^|[\\/])\.env(?:\.[^\\/\s"']*)?$/i,
  /(?:^|[\\/])appsettings\.(?!example\.json$)[^\\/\s"']+\.json$/i,
  /(?:^|[\\/])secrets\.json$/i,
  /\.(?:key|pfx|pem)$/i,
];

const SECRET_INLINE_PATTERNS = [
  /(?:^|[\s"'`=\\/])\.env(?:\.(?!(?:example|development|test)(?:$|[\s"'`]))[A-Za-z0-9_.-]+)?(?=$|[\s"'`])/i,
  /appsettings\.(?!example\.json\b)[A-Za-z0-9_.-]+\.json/i,
  /\bsecrets\.json\b/i,
  /\S+\.(?:key|pfx|pem)\b/i,
];

const DESTRUCTIVE_COMMAND_PATTERNS = [
  { name: 'dotnet ef database drop', regex: /\bdotnet\s+ef\s+database\s+drop\b/i },
  { name: 'git push --force/-f', regex: /\bgit\s+push\b[^\n]*\s(?:--force|-f)(?:\s|$)/i },
  { name: 'git reset --hard', regex: /\bgit\s+reset\b[^\n]*--hard\b/i },
  { name: 'rm -rf', regex: /\brm\s+(?:-[a-zA-Z]*r[a-zA-Z]*f|-[a-zA-Z]*f[a-zA-Z]*r)\b/i },
  {
    name: 'Remove-Item -Recurse -Force',
    regex: /\bRemove-Item\b(?=[^\n]*-Recurse\b)(?=[^\n]*-Force\b)/i,
  },
  {
    name: 'DROP/TRUNCATE TABLE/DATABASE',
    regex: /\b(?:DROP|TRUNCATE)\s+(?:TABLE|DATABASE)\b/i,
  },
];

function checkSecretPath(candidate) {
  if (!candidate || typeof candidate !== 'string') return null;
  const trimmed = candidate.trim();
  if (PUBLIC_ENV_ALLOWLIST.test(trimmed)) return null;
  for (const re of SECRET_FILE_PATTERNS) {
    if (re.test(trimmed)) return `Access to secret file "${trimmed}" is blocked`;
  }
  return null;
}

function checkCommand(command) {
  if (!command || typeof command !== 'string') return null;

  for (const { name, regex } of DESTRUCTIVE_COMMAND_PATTERNS) {
    if (regex.test(command)) {
      return `Destructive command blocked (${name})`;
    }
  }

  for (const re of SECRET_INLINE_PATTERNS) {
    if (re.test(command)) {
      return 'Command references restricted secret file (.env*, appsettings.*.json, or secrets.json)';
    }
  }

  return null;
}

function main() {
  let raw = '';
  try {
    raw = fs.readFileSync(0, 'utf8');
  } catch {
    process.exit(0);
  }

  if (!raw || !raw.trim()) {
    process.exit(0);
  }

  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    process.exit(0);
  }

  const toolName = payload.tool_name || payload.toolName || 'unknown';
  const input = payload.tool_input || payload.toolInput || {};

  const pathCandidates = [
    input.file_path,
    input.path,
    input.Path,
    input.target_file,
    input.TargetFile,
  ].filter(Boolean);

  for (const p of pathCandidates) {
    const reason = checkSecretPath(p);
    if (reason) {
      logBlock(toolName, reason, p);
      console.error(`[pre-tool-guard] BLOCKED: ${reason}`);
      process.exit(2);
    }
  }

  const command = input.command || input.CommandLine || input.cmd || '';
  if (command) {
    const reason = checkCommand(command);
    if (reason) {
      logBlock(toolName, reason, command);
      console.error(`[pre-tool-guard] BLOCKED: ${reason}`);
      process.exit(2);
    }
  }

  process.exit(0);
}

main();
