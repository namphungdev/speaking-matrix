---
name: np-verify-ship
description: Verifies live frontend-to-backend integration, runs full monorepo mechanical validation and yarn quality gates, performs a self-audit diff checklist, and syncs docs/architecture.md before git commit. Use when finishing a feature or preparing to ship.
---

# NP Verify & Ship (Integration, Audit & Sync)

## 1. Live Integration Verification
- Confirm `apps/web/.env.development` has `VITE_APP_ENABLE_API_MOCKING=false` and `VITE_APP_API_URL` pointing to the live `.NET` backend.
- Cross-check route, HTTP method, `BaseRequest<T>` / `BaseResponse<T>` (`camelCase`) fields in `apps/web/src/features/<feature>/api/` against Swagger and `docs/contracts/<feature>.json`.
- Verify Liquid Glass styling and all 4 UI states (**Default / Loading / Empty / Error**) in the browser.

## 2. Automated Quality Gates
- Run inside `apps/web/`:
  ```bash
  yarn check-types
  yarn lint
  yarn test --run
  yarn build
  ```
- Run from the repo root:
  `node .agents/scripts/validate.mjs` (confirm all 4 gates PASS: Clean Arch + BE Build + BE xUnit Tests + FE `yarn build`).

## 3. Self-Audit Diff Checklist
Inspect `git diff` against these 5 checks:
- [ ] Zero secrets, connection strings, JWT keys, or `.env.local` in tracked files.
- [ ] No `EnsureCreated()`, no obvious N+1 queries, and `.AsNoTracking()` on read-only queries.
- [ ] 100% alignment with `docs/specs/<feature>.md` and `docs/contracts/<feature>.json` (no Contract Drift).
- [ ] New FE feature registered in `apps/web/.eslintrc.cjs` `import/no-restricted-paths`; UI handles all 4 states.
- [ ] Free package versions preserved (`MediatR` `12.5.0`, `AutoMapper` `14.0.0`).

## 4. Prevent Documentation Drift & Handoff
- If the feature added new DB tables, major modules, or ADRs, update `docs/architecture.md` concisely.
- Output a completion summary with changed files, gate results, and manual browser/Swagger test steps before `git commit`.
