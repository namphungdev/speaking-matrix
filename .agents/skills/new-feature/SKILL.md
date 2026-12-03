---
name: new-feature
description: End-to-end Contract-First workflow for building a new full-stack feature in speaking-matrix (Spec -> Plan Gate -> Implementation -> Verification).
---

# Workflow: /new-feature

Follow these 4 stages strictly in order. Do not skip stages or jump straight into coding.

## Stage 1: Contract & Spec
1. Clarify the feature goal, user flow, and acceptance criteria.
2. Inspect relevant existing files in `services/api/SpeakingMatrix` and `apps/web/src` to avoid duplicating entities, endpoints, or UI components.
3. Draft a concise feature specification in `docs/specs/<feature-slug>.md` containing:
   - **Scope & User Stories** (in-scope and explicit out-of-scope).
   - **API Contract** (endpoints, HTTP methods, auth requirement, exact JSON request/response DTOs, error status codes).
   - **Data Model Impact** (new/modified entities, relationships, SQL Server constraints, migration needed: Yes/No).
   - **Frontend Impact** (screens/components, custom hooks, loading/error/empty states).

## Stage 2: Plan & Approval Gate (HARD STOP)
1. Create an implementation plan in `docs/plans/<YYYY-MM-DD>-<feature-slug>.md` listing:
   - Exact files to create or modify in **Backend** (`Domain` -> `Application` -> `Infrastructure` -> `Api`).
   - Exact EF Core migration name (if schema changes are required).
   - Exact files to create or modify in **Frontend** (`services/` -> `hooks/` -> `components/`).
   - Verification checklist (build commands and manual test scenarios).
2. Present a concise summary of the Contract and Plan to the user.
3. **HARD STOP:** Explicitly ask for user approval. Do NOT write or edit any source code in `services/api/` or `apps/web/` until the user approves the plan.

## Stage 3: Implementation (BE -> Migration -> FE)
Execute only after user approval:
1. **Backend:**
   - Implement Domain entities/rules in `SpeakingMatrix.Domain`.
   - Implement Commands, Queries, DTOs, Validators, and Handlers in `SpeakingMatrix.Application`.
   - Add Fluent API configurations and update `DbContext`/DI in `SpeakingMatrix.Infrastructure`.
   - Add thin Controller endpoints in `SpeakingMatrix.Api` matching the Stage 1 Contract.
2. **EF Core Migration (if schema changed):**
   - Run `dotnet ef migrations add <MigrationName> --project services/api/SpeakingMatrix/SpeakingMatrix.Infrastructure --startup-project services/api/SpeakingMatrix/SpeakingMatrix.Api`.
   - Review the generated migration file.
   - **STOP:** Do NOT run `dotnet ef database update`.
3. **Frontend:**
   - Implement API client functions in `apps/web/src/services/` matching the exact Stage 1 DTOs.
   - Implement state/data hooks in `apps/web/src/hooks/`.
   - Build or update UI components in `apps/web/src/components/` with Tailwind CSS and full loading/error/empty state handling.

## Stage 4: Verification & Handoff
1. Run backend build:
   `dotnet build services/api/SpeakingMatrix/SpeakingMatrix.slnx`
2. Run frontend build:
   `npm --prefix apps/web run build`
3. Security & hygiene check:
   - Confirm no secrets, connection strings, or JWT keys were added to `appsettings*.json` or tracked files.
   - Confirm `EnsureCreated()` was not introduced.
4. Provide a concise completion report:
   - Summary of implemented files and build results.
   - If a migration was generated, provide the exact `dotnet ef database update` command for the user to execute manually against MonsterASP SQL Server, followed by Swagger test steps.