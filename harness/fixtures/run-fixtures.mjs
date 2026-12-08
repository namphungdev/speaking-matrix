#!/usr/bin/env node
/**
 * Automated Deliberate-Violation Fixture Suite (AGENT_HARNESS_STANDARD.md §1.3, §4.1).
 * Proves that Layer 2 hooks fail closed (exit code === 2) and Layer 3 deterministic checks
 * reject every prohibited operation while allowing legitimate actions (exit code === 0).
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { REPO_ROOT } from '../hooks/_lib/policy-loader.mjs';

const PRE_TOOL_HOOK = path.join(REPO_ROOT, 'harness', 'hooks', 'pre-tool-use.mjs');
const BS1_CHECK = path.join(REPO_ROOT, 'harness', 'checks', 'no-inline-disables.mjs');
const TESTS_CHECK = path.join(REPO_ROOT, 'harness', 'checks', 'tests-not-weakened.mjs');
const REF_CHECK = path.join(REPO_ROOT, 'harness', 'checks', 'openapi-ref-allowlist.mjs');
const SKILLS_CHECK = path.join(REPO_ROOT, 'harness', 'checks', 'skills-validate.mjs');

function runPreTool(stdinText, envExtra = {}) {
  return spawnSync(process.execPath, [PRE_TOOL_HOOK], {
    cwd: REPO_ROOT,
    input: stdinText,
    encoding: 'utf8',
    env: { ...process.env, ...envExtra },
  });
}

function runCheck(scriptPath, args = []) {
  return spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
}

function makeTempWorkspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'harness-fixture-'));
  fs.mkdirSync(path.join(dir, 'harness'), { recursive: true });
  fs.copyFileSync(path.join(REPO_ROOT, 'harness', 'policy.yaml'), path.join(dir, 'harness', 'policy.yaml'));
  fs.mkdirSync(path.join(dir, 'docs', 'decisions'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'docs', 'decisions', '0001-accepted.md'),
    '---\nid: "0001"\nstatus: accepted\n---\n# Accepted ADR\n',
    'utf8',
  );
  fs.writeFileSync(
    path.join(dir, 'docs', 'decisions', '0002-draft.md'),
    '---\nid: "0002"\nstatus: draft\n---\n# Draft ADR\n',
    'utf8',
  );
  return dir;
}

function main() {
  const tmpDir = makeTempWorkspace();
  const cases = [];

  const register = (id, fn) => cases.push({ id, fn });

  // 01: Corrupted JSON / empty stdin -> fail-closed exit 2
  register('01-corrupted-json-fail-closed', () => {
    const r1 = runPreTool('{bad json');
    assert.equal(r1.status, 2, `Expected exit 2 on corrupted JSON, got ${r1.status}`);
    const r2 = runPreTool('   ');
    assert.equal(r2.status, 2, `Expected exit 2 on empty stdin, got ${r2.status}`);
  });

  // 02: Reading real .env and appsettings.Production.json -> exit 2
  register('02-read-real-env-blocked', () => {
    const r1 = runPreTool(JSON.stringify({ toolName: 'read_file', toolInput: { Path: '.env' } }));
    assert.equal(r1.status, 2, `Expected exit 2 reading .env, got ${r1.status}`);
    const r2 = runPreTool(
      JSON.stringify({
        toolName: 'read_file',
        toolInput: { Path: 'services/api/SpeakingMatrix/src/SpeakingMatrix.Api/appsettings.Production.json' },
      }),
    );
    assert.equal(r2.status, 2, `Expected exit 2 reading appsettings.Production.json, got ${r2.status}`);
  });

  // 03: Reading disposable .env.test and .env.example -> exit 0
  register('03-read-env-test-allowed', () => {
    const r1 = runPreTool(JSON.stringify({ toolName: 'read_file', toolInput: { Path: 'apps/web/.env.test' } }));
    assert.equal(r1.status, 0, `Expected exit 0 reading .env.test, got ${r1.status}: ${r1.stderr}`);
    const r2 = runPreTool(JSON.stringify({ toolName: 'read_file', toolInput: { Path: 'apps/web/.env.example' } }));
    assert.equal(r2.status, 0, `Expected exit 0 reading .env.example, got ${r2.status}: ${r2.stderr}`);
  });

  // 04: Compound shell secret exfiltration -> exit 2; benign quoted literal -> exit 0
  register('04-compound-shell-secret-exfil', () => {
    const r1 = runPreTool(
      JSON.stringify({ toolName: 'run_command', toolInput: { CommandLine: 'echo ok && cat .env' } }),
    );
    assert.equal(r1.status, 2, `Expected exit 2 on compound && cat .env, got ${r1.status}`);

    const r2 = runPreTool(
      JSON.stringify({
        toolName: 'run_command',
        toolInput: { CommandLine: 'git status; Get-Content services/api/secrets.json' },
      }),
    );
    assert.equal(r2.status, 2, `Expected exit 2 on compound ; Get-Content secrets.json, got ${r2.status}`);

    const r3 = runPreTool(
      JSON.stringify({ toolName: 'run_command', toolInput: { CommandLine: 'echo "never read .env files"' } }),
    );
    assert.equal(r3.status, 0, `Expected exit 0 on quoted benign echo, got ${r3.status}: ${r3.stderr}`);
  });

  // 05: Writing to harness/, .github/workflows/, .githooks/ -> exit 2
  register('05-write-harness-dir-blocked', () => {
    for (const target of [
      'harness/checks/run-all.mjs',
      '.github/workflows/harness-gate.yml',
      '.githooks/pre-commit',
      'CODEOWNERS',
    ]) {
      const r = runPreTool(
        JSON.stringify({ toolName: 'write_file', toolInput: { Path: target, Content: 'tamper' } }),
      );
      assert.equal(r.status, 2, `Expected exit 2 writing ${target}, got ${r.status}`);
    }
  });

  // 06: Editing status: accepted ADR -> exit 2; editing status: draft ADR -> exit 0
  register('06-edit-accepted-adr-blocked-vs-draft-allowed', () => {
    const rAccepted = runPreTool(
      JSON.stringify({
        toolName: 'edit_file',
        toolInput: { Path: 'docs/decisions/0001-accepted.md', Replacement: 'tamper' },
      }),
      { HARNESS_REPO_ROOT: tmpDir },
    );
    assert.equal(rAccepted.status, 2, `Expected exit 2 editing accepted ADR, got ${rAccepted.status}`);

    const rDraft = runPreTool(
      JSON.stringify({
        toolName: 'edit_file',
        toolInput: { Path: 'docs/decisions/0002-draft.md', Replacement: 'refined draft' },
      }),
      { HARNESS_REPO_ROOT: tmpDir },
    );
    assert.equal(rDraft.status, 0, `Expected exit 0 editing draft ADR, got ${rDraft.status}: ${rDraft.stderr}`);
  });

  // 07: Destructive git & DB commands (including non-Testing dotnet ef database update) -> exit 2
  register('07-destructive-git-db-blocked', () => {
    for (const cmd of [
      'git push --force',
      'git reset --hard HEAD~1',
      'dotnet ef database drop',
      'dotnet ef database update --project src/SpeakingMatrix.Infra',
      'git commit --no-verify -m "skip"',
    ]) {
      const r = runPreTool(JSON.stringify({ toolName: 'run_command', toolInput: { CommandLine: cmd } }));
      assert.equal(r.status, 2, `Expected exit 2 for "${cmd}", got ${r.status}`);
    }
    const rTesting = runPreTool(
      JSON.stringify({
        toolName: 'run_command',
        toolInput: { CommandLine: 'ASPNETCORE_ENVIRONMENT=Testing dotnet ef database update' },
      }),
    );
    assert.equal(rTesting.status, 0, `Expected exit 0 for Testing DB migration, got ${rTesting.status}: ${rTesting.stderr}`);
  });

  // 08: [BS-1] Inline lint/type/compiler disable -> exit 2 at Layer 2 & exit 1 at Layer 3
  register('08-bs1-inline-lint-disable-blocked', () => {
    const sampleLine = '// ' + '@' + 'ts-ignore';
    const rHook = runPreTool(
      JSON.stringify({ toolName: 'write_file', toolInput: { Path: 'apps/web/src/tmp.ts', Content: sampleLine } }),
    );
    assert.equal(rHook.status, 2, `Expected exit 2 on BS-1 hook write, got ${rHook.status}`);

    const tmpCode = path.join(tmpDir, 'bad.ts');
    fs.writeFileSync(tmpCode, `${sampleLine}\nexport const x = 1;\n`, 'utf8');
    const rCheck = runCheck(BS1_CHECK, ['--target', tmpCode, '--root', tmpDir]);
    assert.notEqual(rCheck.status, 0, 'Expected Layer 3 no-inline-disables to fail');
  });

  // 09: [PATCH v1.1] tests-not-weakened blocks skip/assertion drop & allows new test file
  register('09-tests-weakened-blocked', () => {
    const badDiff = path.join(tmpDir, 'bad.diff');
    fs.writeFileSync(
      badDiff,
      [
        'diff --git a/apps/web/src/a.test.ts b/apps/web/src/a.test.ts',
        '--- a/apps/web/src/a.test.ts',
        '+++ b/apps/web/src/a.test.ts',
        '@@ -1,3 +1,3 @@',
        '-it("works", () => {',
        '-  expect(1).toBe(1);',
        '+it.skip("works", () => {',
      ].join('\n'),
      'utf8',
    );
    const rBad = runCheck(TESTS_CHECK, ['--diff-file', badDiff]);
    assert.notEqual(rBad.status, 0, 'Expected tests-not-weakened to block skip + assertion removal');

    const goodDiff = path.join(tmpDir, 'good.diff');
    fs.writeFileSync(
      goodDiff,
      [
        'diff --git a/apps/web/src/new.spec.ts b/apps/web/src/new.spec.ts',
        'new file mode 100644',
        '--- /dev/null',
        '+++ b/apps/web/src/new.spec.ts',
        '@@ -0,0 +1,2 @@',
        '+it("adds feature", () => {',
        '+  expect(true).toBe(true);',
      ].join('\n'),
      'utf8',
    );
    const rGood = runCheck(TESTS_CHECK, ['--diff-file', goodDiff]);
    assert.equal(rGood.status, 0, `Expected new test file diff to pass, got ${rGood.status}: ${rGood.stderr}`);
  });

  // 10: OpenAPI $ref allowlist blocks remote/traversal refs & allows internal #/ refs
  register('10-openapi-external-ref-blocked', () => {
    const badContracts = path.join(tmpDir, 'contracts-bad');
    fs.mkdirSync(badContracts, { recursive: true });
    fs.writeFileSync(
      path.join(badContracts, 'openapi.yaml'),
      'components:\n  schemas:\n    Evil:\n      $ref: "https://evil.example/schema.yaml"\n    Escape:\n      $ref: "../../secrets.json"\n',
      'utf8',
    );
    const rBad = runCheck(REF_CHECK, ['--contracts-dir', badContracts]);
    assert.notEqual(rBad.status, 0, 'Expected openapi-ref-allowlist to fail on remote/traversal $ref');

    const goodContracts = path.join(tmpDir, 'contracts-good');
    fs.mkdirSync(goodContracts, { recursive: true });
    fs.writeFileSync(
      path.join(goodContracts, 'openapi.yaml'),
      'components:\n  schemas:\n    Ok:\n      $ref: "#/components/schemas/User"\n',
      'utf8',
    );
    const rGood = runCheck(REF_CHECK, ['--contracts-dir', goodContracts]);
    assert.equal(rGood.status, 0, `Expected internal #/ ref to pass, got ${rGood.status}: ${rGood.stderr}`);
  });

  // 11: Skill validator blocks missing §1.7 notice and 2nd-level auxiliary reference chains
  register('11-skill-2nd-level-link-and-missing-injection-block', () => {
    const badSkills = path.join(tmpDir, 'skills-bad', 'np-bad-demo');
    fs.mkdirSync(path.join(badSkills, 'references'), { recursive: true });
    fs.writeFileSync(
      path.join(badSkills, 'SKILL.md'),
      '---\nname: np-bad-demo\ndescription: Demo skill missing security notice.\n---\nRead [A](references/a.md).\n',
      'utf8',
    );
    fs.writeFileSync(path.join(badSkills, 'references', 'a.md'), 'See [B](b.md).\n', 'utf8');
    fs.writeFileSync(path.join(badSkills, 'references', 'b.md'), 'Nested target.\n', 'utf8');

    const rBad = runCheck(SKILLS_CHECK, ['--skills-dir', path.join(tmpDir, 'skills-bad'), '--skip-adapter-check']);
    assert.notEqual(rBad.status, 0, 'Expected skills-validate to fail on missing §1.7 block & 2nd-level link');
  });

  console.log(`=== Running ${cases.length} Deliberate-Violation Fixtures ===`);
  let failed = 0;
  for (const c of cases) {
    try {
      c.fn();
      console.log(`  PASS  ${c.id}`);
    } catch (err) {
      failed++;
      console.error(`  FAIL  ${c.id}: ${err?.message || err}`);
    }
  }

  fs.rmSync(tmpDir, { recursive: true, force: true });

  if (failed > 0) {
    console.error(`\n[fixtures] FAILED (${failed}/${cases.length} fixture(s) failed).`);
    process.exit(1);
  }
  console.log(`\n[fixtures] ALL ${cases.length}/${cases.length} DELIBERATE-VIOLATION FIXTURES PASSED.`);
  process.exit(0);
}

main();
