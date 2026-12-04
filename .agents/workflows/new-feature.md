---
description: End-to-end 5-Stage Contract-First workflow with 2 Human Gates, Fast-Track exception, and np-* skill orchestration.
---

# Workflow: /new-feature (5-Stage Contract-First)

## Fast-Track Exception
- Small tasks (1–2 files) that **do NOT change DB Schema** and **do NOT change API Contract** may skip Stages 1–3 and execute directly, provided `node .agents/scripts/validate.mjs` passes at the end.

## Stage 1: Architecture & Discovery
1. **MANDATORY:** Read `docs/architecture.md` and `services/api/AGENTS.md` first.
2. Clarify goals, user flow, and inspect existing BE/FE code (`services/api/SpeakingMatrix/src/` and `apps/web/src/`).

## Stage 2 & 3: Spec, Plan & Human Gate 1 (`np-plan-feature`)
- Invoke skill **`np-plan-feature`**:
  1. Create `docs/specs/<NNN>-<feature-slug>.md` (or update existing living spec) using `docs/specs/README.md`.
  2. Create `docs/plans/<YYYY-MM-DD>-<feature-slug>.md`.
  3. **HUMAN GATE 1 (HARD STOP):** Present Contract + Plan summary and wait for user approval (*"Approve"*, *"Làm BE trước"*, or *"Làm FE Mock trước"*).

## Stage 4A: Backend Vertical Slice & Human Gate 2 (`np-dotnet-cqrs`)
- Invoke skill **`np-dotnet-cqrs`**:
  1. Implement `Domain` → `Infra`/`PersistenceFactory` → `Application` → `Api` → `Application.Tests`.
  2. If schema changed, run `dotnet ef migrations add <MigrationName> --project src/SpeakingMatrix.Infra --startup-project src/SpeakingMatrix.Api` (NEVER run `database update`).
  3. **HUMAN GATE 2 (HARD STOP if migration generated):** Hand off `dotnet ef database update` command to the user and wait for remote SQL Server + Swagger confirmation.

## Stage 4B: Frontend Mock-First UI (`np-react-ui`)
- Invoke skill **`np-react-ui`** (can run in parallel with or before Stage 4A using Mock-First mode):
  1. Ensure `src/services/apiClient.js` exists, implement `src/services/<feature>Service.js`, `src/hooks/use<Feature>.js`, and `src/components/*.jsx` (with `loading`, `empty`, `error`, `success` states).
  2. Verify `npm --prefix apps/web run build`.

## Stage 5: Integration, Audit & Ship (`np-verify-ship`)
- Invoke skill **`np-verify-ship`**:
  1. Switch Mock service to Real API (`apiClient.js`), verify against Swagger.
  2. Run `node .agents/scripts/validate.mjs` (4/4 gates PASS).
  3. Run the 5-point Self-Audit Diff Checklist and sync `docs/architecture.md` if schema/ADRs changed.
