import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

export const API_DIR = 'services/api/SpeakingMatrix';
export const WEB_DIR = 'apps/web';

const API_PATH = path.resolve(ROOT_DIR, API_DIR);
const WEB_PATH = path.resolve(ROOT_DIR, WEB_DIR);

const SKIP_DIRS = new Set(['bin', 'obj', 'node_modules', '.git', '.vs']);

function findCsprojFiles(dir, { excludeTests = false } = {}) {
  const results = [];
  if (!fs.existsSync(dir)) return results;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      if (entry.name.endsWith('.csproj')) {
        results.push(path.join(dir, entry.name));
      }
      continue;
    }
    if (SKIP_DIRS.has(entry.name)) continue;
    if (excludeTests && entry.name.toLowerCase() === 'tests') continue;
    results.push(...findCsprojFiles(path.join(dir, entry.name), { excludeTests }));
  }
  return results;
}

function classifyLayer(projectName) {
  const lower = projectName.toLowerCase();
  const segments = lower.split('.');
  const last = segments[segments.length - 1];

  if (last === 'shared' || lower.endsWith('.shared')) return 'Shared';
  if (last === 'domain' || lower.endsWith('.domain')) return 'Domain';
  if (last === 'application' || lower.endsWith('.application')) return 'Application';
  if (last === 'infra' || last === 'infrastructure' || lower.endsWith('.infra') || lower.endsWith('.infrastructure')) {
    return 'Infra';
  }
  if (last === 'persistencefactory' || lower.endsWith('.persistencefactory')) return 'PersistenceFactory';
  if (last === 'api' || lower.endsWith('.api')) return 'Api';
  return null;
}

function parseCsproj(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const projectRefs = [];
  const packageRefs = [];

  const projRegex = /<ProjectReference\s+[^>]*Include\s*=\s*["']([^"']+)["'][^>]*\/?>/gi;
  let match;
  while ((match = projRegex.exec(content)) !== null) {
    const refName = path.basename(match[1].replace(/\\/g, '/'), '.csproj');
    projectRefs.push(refName);
  }

  const pkgRegex = /<PackageReference\s+[^>]*Include\s*=\s*["']([^"']+)["'][^>]*\/?>/gi;
  while ((match = pkgRegex.exec(content)) !== null) {
    packageRefs.push(match[1]);
  }

  return { projectRefs, packageRefs };
}

function checkCleanArchitecture() {
  console.log('[1/4] Clean Architecture check...');
  const srcDir = path.join(API_PATH, 'src');
  const scanRoot = fs.existsSync(srcDir) ? srcDir : API_PATH;
  const csprojFiles = findCsprojFiles(scanRoot, { excludeTests: true });

  if (csprojFiles.length === 0) {
    console.error(`  FAIL: No .csproj files found under ${scanRoot}`);
    return false;
  }

  const violations = [];

  for (const csproj of csprojFiles) {
    const projectName = path.basename(csproj, '.csproj');
    const layer = classifyLayer(projectName);
    if (!layer) continue;

    const { projectRefs, packageRefs } = parseCsproj(csproj);

    for (const refName of projectRefs) {
      const refLayer = classifyLayer(refName);
      if (!refLayer) continue;

      if (layer === 'Shared') {
        violations.push(`${projectName} (Shared) must not reference ${refName} (${refLayer})`);
      } else if (layer === 'Domain' && refLayer !== 'Shared') {
        violations.push(`${projectName} (Domain) may only reference Shared, not ${refName} (${refLayer})`);
      } else if (
        layer === 'Application' &&
        (refLayer === 'Infra' || refLayer === 'PersistenceFactory' || refLayer === 'Api')
      ) {
        violations.push(`${projectName} (Application) must not reference ${refName} (${refLayer})`);
      } else if ((layer === 'Infra' || layer === 'PersistenceFactory') && refLayer === 'Api') {
        violations.push(`${projectName} (${layer}) must not reference ${refName} (Api)`);
      }
    }

    for (const pkg of packageRefs) {
      const pkgLower = pkg.toLowerCase();
      if (layer === 'Domain') {
        if (pkgLower === 'microsoft.entityframeworkcore' || pkgLower.startsWith('microsoft.entityframeworkcore.')) {
          violations.push(`${projectName} (Domain) must not reference package ${pkg}`);
        }
        if (pkgLower === 'microsoft.aspnetcore' || pkgLower.startsWith('microsoft.aspnetcore.')) {
          violations.push(`${projectName} (Domain) must not reference package ${pkg}`);
        }
      } else if (layer === 'Application') {
        if (pkgLower === 'microsoft.aspnetcore.mvc' || pkgLower.startsWith('microsoft.aspnetcore.mvc.')) {
          violations.push(`${projectName} (Application) must not reference package ${pkg}`);
        }
      }
    }
  }

  if (violations.length > 0) {
    for (const v of violations) {
      console.error(`  FAIL: ${v}`);
    }
    return false;
  }

  console.log(`  PASS: Verified ${csprojFiles.length} project(s) with 0 architecture violations.`);
  return true;
}

function runCommand(label, command, cwd) {
  console.log(`${label}...`);
  const result = spawnSync(command, {
    cwd,
    shell: true,
    stdio: 'inherit',
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    console.error(`  FAIL: "${command}" exited with code ${result.status ?? 1}`);
    return false;
  }
  console.log(`  PASS: ${label}`);
  return true;
}

function main() {
  let ok = true;

  if (!checkCleanArchitecture()) {
    ok = false;
  }

  if (ok && !runCommand('[2/4] Backend Build', 'dotnet build --nologo -v q', API_PATH)) {
    ok = false;
  }

  if (ok) {
    const testsDir = path.join(API_PATH, 'tests');
    const testProjects = findCsprojFiles(testsDir);
    if (testProjects.length > 0) {
      if (!runCommand('[3/4] Backend Unit Tests', 'dotnet test --no-build --nologo -v q', API_PATH)) {
        ok = false;
      }
    } else {
      console.log('[3/4] Backend Unit Tests... SKIP (no test projects in tests/)');
    }
  }

  if (ok && !runCommand('[4/7] Frontend Type Check', 'corepack yarn check-types', WEB_PATH)) {
    ok = false;
  }

  if (ok && !runCommand('[5/7] Frontend Lint & Boundaries', 'corepack yarn lint', WEB_PATH)) {
    ok = false;
  }

  if (ok && !runCommand('[6/7] Frontend Unit Tests', 'corepack yarn test --run', WEB_PATH)) {
    ok = false;
  }

  if (ok && !runCommand('[7/7] Frontend Build', 'corepack yarn build', WEB_PATH)) {
    ok = false;
  }

  if (!ok) {
    console.error('\nValidation FAILED.');
    process.exit(1);
  }

  console.log('\nAll validation gates PASSED.');
  process.exit(0);
}

main();
