---
description: End-to-end 5-Stage Contract-First workflow with 2 Human Gates, Fast-Track exception, and np-* skill/workflow orchestration.
---

# Workflow: /new-feature (5-Stage Contract-First)

## Fast-Track Exception
- Small tasks (1–2 files) that **do NOT change DB Schema** and **do NOT change API Contract** may skip Stages 1–3 and execute directly, provided `node .agents/scripts/validate.mjs` passes at the end.

## Stage 1: Architecture & Discovery
1. **MANDATORY:** Read `docs/architecture.md`, `services/api/AGENTS.md`, and `apps/web/AGENTS.md` first.
2. Clarify goals, user flow, and inspect existing BE/FE code (`services/api/SpeakingMatrix/src/` and `apps/web/src/`).

## Stage 2 & 3: Spec, Contract, Plan & Human Gate 1 (`np-plan-feature`)
- Invoke skill **`np-plan-feature`**:
  1. Create/update `docs/specs/<feature>.md` and `docs/contracts/<feature>.json` (compact JSON DTO Contract SSOT; plus `docs/prototypes/<feature>.html` for Canvas-Driven FE).
  2. Create `docs/plans/<feature>-be-plan.md` and/or `docs/plans/<feature>-fe-plan.md`.
  3. **[Contract Change Gate]:** If FE Gap Check or Canvas modifies `docs/contracts/<feature>.json` after BE planning/coding began, stop for user approval and re-sync BE before Stage 5.
  4. **HUMAN GATE 1 (HARD STOP):** Present Contract + Plan summary and wait for user approval (*"Approve"*, *"Làm BE trước"*, or *"Làm FE Mock trước"*).

## Stage 4A: Backend Vertical Slice & Human Gate 2 (`np-dotnet-cqrs`)
- Invoke skill **`np-dotnet-cqrs`**:
  1. Implement `Domain` → `Infra`/`PersistenceFactory` → `Application` → `Api` → `Application.Tests`.
  2. If schema changed, run `dotnet ef migrations add <MigrationName> --project src/SpeakingMatrix.Infra --startup-project src/SpeakingMatrix.Api` (NEVER run `database update`).
  3. **HUMAN GATE 2 (HARD STOP if migration generated):** Hand off `dotnet ef database update` command to the user and wait for remote SQL Server + Swagger confirmation.

## Stage 4B: Frontend Canvas-Driven & Contract-First UI (`np-fe-canvas-contract` / `np-react-ui`)
- Follow workflow **`.agents/workflows/np-fe-canvas-contract.md`** and skill **`np-react-ui`**:
  1. Update `apps/web/.eslintrc.cjs` `import/no-restricted-paths` zone for the new feature.
  2. Implement typed API layer (`apps/web/src/features/<feature>/api/`), Browser/Hardware hooks (`src/lib/` or `src/hooks/`), and UI components with all 4 states (`Default`/`Loading`/`Empty`/`Error`).
  3. Run `yarn check-types`, `yarn lint`, `yarn test --run`, and `yarn build` inside `apps/web/`.

## Stage 5: Integration, Audit & Ship (`np-verify-ship`)
- Invoke skill **`np-verify-ship`**:
  1. Confirm `VITE_APP_ENABLE_API_MOCKING=false` against live BE API and verify against Swagger.
  2. Run `node .agents/scripts/validate.mjs` (4/4 gates PASS).
  3. Run the 5-point Self-Audit Diff Checklist and sync `docs/architecture.md` if schema/ADRs changed.
