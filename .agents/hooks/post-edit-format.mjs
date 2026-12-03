import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');
const API_PATH = path.join(ROOT_DIR, 'services', 'api', 'SpeakingMatrix');
const WEB_PRETTIER = path.join(ROOT_DIR, 'apps', 'web', 'node_modules', '.bin', 'prettier.cmd');

const JS_CSS_EXTS = new Set(['.js', '.jsx', '.ts', '.tsx', '.css']);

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

  const input = payload.tool_input || payload.toolInput || {};
  const filePath = input.file_path || input.path || input.Path || input.TargetFile;
  if (!filePath || typeof filePath !== 'string') {
    process.exit(0);
  }

  const absPath = path.isAbsolute(filePath) ? filePath : path.resolve(ROOT_DIR, filePath);
  if (!fs.existsSync(absPath)) {
    process.exit(0);
  }

  const ext = path.extname(absPath).toLowerCase();

  if (ext === '.cs') {
    const slnPath = path.join(API_PATH, 'SpeakingMatrix.slnx');
    if (fs.existsSync(slnPath)) {
      const rel = path.relative(API_PATH, absPath);
      spawnSync(`dotnet format SpeakingMatrix.slnx --include "${rel}" --verbosity quiet`, {
        cwd: API_PATH,
        shell: true,
        stdio: 'ignore',
      });
    }
  } else if (JS_CSS_EXTS.has(ext)) {
    if (fs.existsSync(WEB_PRETTIER)) {
      spawnSync(`"${WEB_PRETTIER}" --write "${absPath}"`, {
        cwd: path.join(ROOT_DIR, 'apps', 'web'),
        shell: true,
        stdio: 'ignore',
      });
    }
  }

  process.exit(0);
}

main();
