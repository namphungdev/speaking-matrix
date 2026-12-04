---
name: np-verify-ship
description: Connects Mock-First frontend services to live backend APIs, runs full monorepo mechanical validation, performs a self-audit diff checklist, and syncs docs/architecture.md before git commit. Use when finishing a feature or preparing to ship.
---

# NP Verify & Ship (Integration, Audit & Sync)

## 1. Integration Wiring (Mock -> Real API)
- If the feature used Mock-First mode, switch `apps/web/src/services/<feature>Service.js` from mock payloads to `apiClient.js` calls against live backend endpoints.
- Cross-check route, HTTP method, `BaseRequest<T>` / `BaseResponse<T>` (`camelCase`) fields against Swagger. Confirm zero edits are needed in `src/components/*.jsx`.
- Verify `VITE_API_BASE_URL` / CORS / `.env.example` are configured cleanly (never commit `.env` with secrets).

## 2. Mechanical Verification
- Run `node .agents/scripts/validate.mjs` from the repo root and confirm all 4 gates PASS:
  1. Clean Architecture dependency check
  2. Backend `dotnet build`
  3. Backend `dotnet test`
  4. Frontend `npm run build`

## 3. Self-Audit Diff Checklist
Inspect `git diff` against these 5 checks:
- [ ] Zero secrets, connection strings, or JWT keys in tracked files.
- [ ] No `EnsureCreated()`, no obvious N+1 queries, and `.AsNoTracking()` on read-only queries.
- [ ] 100% alignment with `docs/specs/<NNN>-<feature-slug>.md` (no Contract Drift).
- [ ] UI handles all 4 states (`loading`, `empty`, `error`, `success`).
- [ ] Free package versions preserved (`MediatR` `12.5.0`, `AutoMapper` `14.0.0`).

## 4. Prevent Documentation Drift & Handoff
- If the feature added new DB tables, major modules, or ADRs, update `docs/architecture.md` concisely.
- Output a completion summary with changed files, `validate.mjs` results, and manual browser/Swagger test steps for the user before `git commit`.
