# Backend Execution Rules (`np-execute`, `task_type: backend`)

Apply these rules strictly when executing an approved Step 5 Backend & Database plan (`sop_step: step-5`).

## 1. Write Scope & Clean Architecture Enforcement
- Confine all production source, migration, and test edits strictly to `services/api/` (plus plan checkboxes and `.work/<###-feature>/`).
- Strictly obey the 6-layer Clean Architecture dependency graph enforced by `arch-boundaries` in `harness/checks.tsv` (`Shared -> Domain -> Application -> Infra / PersistenceFactory -> Api`).
- Keep internal Domain Entities and Application Models decoupled from wire-level API DTOs, with explicit mapping at the API Boundary layer.
- Keep pinned free library versions (`MediatR 12.5.0`, `AutoMapper 14.0.0`).
- **No Reverse Overwrite:** Code-first Swagger/OpenAPI middleware MUST remain read-only and MUST NEVER overwrite `contracts/openapi.yaml`.
- If any contract ambiguity, missing field, or error-code mismatch surfaces against `contracts/openapi.yaml`, **HARD PAUSE** immediately and instruct the Human to run `np-contract-change`.

## 2. Database & Migration Safety (Isolated Testing DB Only)
- Always apply migrations via `await dbContext.Database.MigrateAsync();` — **NEVER** use `EnsureCreated()`.
- Generate migrations using the exact EF Core command declared in `services/api/AGENTS.md`.
- Run and verify migrations **EXCLUSIVELY** against the isolated local SQLite Testing DB configured via `.env.test` (`ASPNETCORE_ENVIRONMENT=Testing`, `Database__Provider=SQLite`, disposable `ConnectionStrings__Default=Data Source=.work/test-speaking-matrix.db`).
- **NEVER** run `dotnet ef database update` against remote, development, staging, or production databases, and **NEVER** run `dotnet ef database drop`, `DROP`, or `TRUNCATE`. Always provide the manual remote migration apply command in the Gate 5b handoff for Human execution post-merge.
- Enforce **Two-Step Migration** for any destructive column/table removal (`Wave 1`: nullable + validation removal; `Wave 2`: separate post-soak PR to drop).

## 3. Verification Commands (Resolve Dynamically From `services/api/AGENTS.md`)
Always resolve and run the exact BE verification commands declared in `services/api/AGENTS.md`:
- Backend build (`dotnet build services/api/SpeakingMatrix/SpeakingMatrix.sln --nologo -v q`)
- Unit tests, isolated Testing DB integration tests, and **Runtime Contract Serialization Tests** (`dotnet test services/api/SpeakingMatrix/SpeakingMatrix.sln --no-build --nologo -v q`)
- Harness checks (`arch-boundaries`, `no-inline-disables`, `tests-not-weakened`, `secrets-and-paths`, `openapi-ref-allowlist`)

Confirm `exit 0` across every command with zero coverage regression and zero `[BS-1]` suppressions (`#pragma warning disable`).
