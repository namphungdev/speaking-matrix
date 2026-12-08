#!/usr/bin/env node
/**
 * .NET 10 Clean Architecture 6-Layer Dependency & Free Package Pinning Checker.
 * Enforces:
 *  - Shared -> Domain -> Application -> Infra / PersistenceFactory -> Api
 *  - No EF Core / AspNetCore in Domain; no AspNetCore.Mvc in Application
 *  - MediatR (12.5.0) and AutoMapper (14.0.0) pinned to free versions per harness/policy.yaml
 */

import fs from 'node:fs';
import path from 'node:path';
import { loadPolicy, REPO_ROOT } from '../hooks/_lib/policy-loader.mjs';

const SKIP_DIRS = new Set(['bin', 'obj', 'node_modules', '.git', '.vs']);

function findCsprojFiles(dir, { excludeTests = false } = {}) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      if (entry.name.endsWith('.csproj')) results.push(path.join(dir, entry.name));
      continue;
    }
    if (SKIP_DIRS.has(entry.name)) continue;
    if (excludeTests && entry.name.toLowerCase() === 'tests') continue;
    results.push(...findCsprojFiles(path.join(dir, entry.name), { excludeTests }));
  }
  return results;
}

function classifyLayer(projectName) {
  const last = projectName.toLowerCase().split('.').pop();
  if (last === 'shared') return 'Shared';
  if (last === 'domain') return 'Domain';
  if (last === 'application') return 'Application';
  if (last === 'infra' || last === 'infrastructure') return 'Infra';
  if (last === 'persistencefactory') return 'PersistenceFactory';
  if (last === 'api') return 'Api';
  return null;
}

function parseCsproj(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const projectRefs = [];
  const packageRefs = [];

  const projRe = /<ProjectReference\s+[^>]*Include\s*=\s*["']([^"']+)["'][^>]*\/?>/gi;
  let m;
  while ((m = projRe.exec(content)) !== null) {
    projectRefs.push(path.basename(m[1].replace(/\\/g, '/'), '.csproj'));
  }

  const pkgRe = /<PackageReference\s+[^>]*Include\s*=\s*["']([^"']+)["'][^>]*Version\s*=\s*["']([^"']+)["'][^>]*\/?>/gi;
  while ((m = pkgRe.exec(content)) !== null) {
    packageRefs.push({ name: m[1], version: m[2] });
  }

  return { projectRefs, packageRefs };
}

function main() {
  const policy = loadPolicy(path.join(REPO_ROOT, 'harness', 'policy.yaml'));
  const pinned = policy?.backend?.pinned_packages || { MediatR: '12.5.0', AutoMapper: '14.0.0' };
  const apiSrc = path.join(REPO_ROOT, 'services', 'api', 'SpeakingMatrix', 'src');
  const csprojFiles = findCsprojFiles(apiSrc, { excludeTests: true });

  if (csprojFiles.length === 0) {
    console.error(`[arch-boundaries] FAIL: No .csproj files found under ${apiSrc}`);
    process.exit(1);
  }

  const violations = [];

  for (const csproj of csprojFiles) {
    const projectName = path.basename(csproj, '.csproj');
    const layer = classifyLayer(projectName);
    const { projectRefs, packageRefs } = parseCsproj(csproj);

    if (layer) {
      for (const refName of projectRefs) {
        const refLayer = classifyLayer(refName);
        if (!refLayer) continue;
        if (layer === 'Shared') {
          violations.push(`${projectName} (Shared) must not reference ${refName} (${refLayer})`);
        } else if (layer === 'Domain' && refLayer !== 'Shared') {
          violations.push(`${projectName} (Domain) may only reference Shared, not ${refName} (${refLayer})`);
        } else if (layer === 'Application' && ['Infra', 'PersistenceFactory', 'Api'].includes(refLayer)) {
          violations.push(`${projectName} (Application) must not reference ${refName} (${refLayer})`);
        } else if (['Infra', 'PersistenceFactory'].includes(layer) && refLayer === 'Api') {
          violations.push(`${projectName} (${layer}) must not reference ${refName} (Api)`);
        }
      }
    }

    for (const { name, version } of packageRefs) {
      const lower = name.toLowerCase();
      if (layer === 'Domain') {
        if (lower === 'microsoft.entityframeworkcore' || lower.startsWith('microsoft.entityframeworkcore.')) {
          violations.push(`${projectName} (Domain) must not reference ${name}`);
        }
        if (lower === 'microsoft.aspnetcore' || lower.startsWith('microsoft.aspnetcore.')) {
          violations.push(`${projectName} (Domain) must not reference ${name}`);
        }
      } else if (layer === 'Application') {
        if (lower === 'microsoft.aspnetcore.mvc' || lower.startsWith('microsoft.aspnetcore.mvc.')) {
          violations.push(`${projectName} (Application) must not reference ${name}`);
        }
      }

      if (Object.prototype.hasOwnProperty.call(pinned, name) && version !== String(pinned[name])) {
        violations.push(`${projectName}: Package ${name} must remain pinned to ${pinned[name]} (found ${version})`);
      }
    }
  }

  if (violations.length > 0) {
    for (const v of violations) console.error(`  FAIL: ${v}`);
    console.error(`[arch-boundaries] FAILED (${violations.length} violation(s)).`);
    process.exit(1);
  }

  console.log(`[arch-boundaries] PASS: Verified ${csprojFiles.length} .csproj file(s) with 0 architecture or pinning violations.`);
  process.exit(0);
}

main();
