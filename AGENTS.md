# Speaking Matrix — Repository-Wide Agent Instructions (Monorepo)

## 1. Project Overview
Speaking Matrix is a monorepo with two independent applications:
- **Frontend (`apps/web`):** React 18.3.1 + Vite 5.4.8 + Tailwind CSS 3.4.13 (Liquid Glass UI).
- **Backend (`services/api/SpeakingMatrix`):** .NET 10 (`net10.0`) ASP.NET Core Web API following Clean Architecture + MediatR.

## 2. Repository Map
- `apps/web/` — Web frontend (`src/`, `src/services/`, `specs/prototype.html`, `AGENTS.md`).
- `services/api/SpeakingMatrix/` — Backend solution `SpeakingMatrix.slnx` (`Api`, `Application`, `Domain`, `Infrastructure`; target CleanArchMediatR layout: `src/{Shared,Domain,Application,Infra|Infrastructure,PersistenceFactory,Api}` + `tests/SpeakingMatrix.Application.Tests`).
- `services/api/docs/architecture/` — Backend architecture decisions (e.g. `persistence.md`).
- `docs/specs/` — Product & API specs.
- `docs/plans/` — Implementation plans (e.g. `2026-10-23-flashcard-3d.md`).
- `docs/adrs/` — Architecture Decision Records.
- `docs/architecture/` — System-wide architecture docs.
- `.agents/` — Single Source of Truth for agent rules, workflows, skills, agents, hooks, and scripts (`validate.mjs`).

## 3. Contract-First Rule
- Frontend and backend are strictly independent; never cross-import files directly between `apps/web` and `services/api`.
- Define and agree on API contracts (endpoints, DTOs, status codes) in `docs/specs/` before implementing coupled features.
- Frontend must isolate all HTTP/API calls and mock data inside `apps/web/src/services/`.

## 4. Database & Persistence Rules
- **DDL only via EF Core Migrations:** All schema changes must go through EF Core Code First Migrations in Infrastructure. Never run raw DDL (`CREATE/ALTER/DROP/TRUNCATE`) manually against the database.
- **MCP SQL Server is Read-Only:** Any SQL Server MCP tool usage is strictly limited to `SELECT` / schema inspection for verification. Never mutate data or schema via MCP.
- Never commit connection strings, secrets, API keys, `.env*`, `appsettings.Development.json`, or `secrets.json`.

## 5. Clean Architecture Boundaries
- `Shared` → no project references.
- `Domain` → only `Shared`; forbidden: `Application`, `Infra`/`Infrastructure`, `PersistenceFactory`, `Api`, `Microsoft.EntityFrameworkCore`, `Microsoft.AspNetCore`.
- `Application` → forbidden: `Infra`/`Infrastructure`, `PersistenceFactory`, `Api`, `Microsoft.AspNetCore.Mvc`.
- `Infra` / `Infrastructure` & `PersistenceFactory` → forbidden: `Api`.

## 6. Verification Strategy
- **Unit Tests:** xUnit tests in `services/api/SpeakingMatrix/tests/` for Application Handlers and Domain logic.
- **API & DB Verification:** Run API smoke tests against Swagger/HTTP endpoints and cross-check persisted state via Read-Only SQL Server MCP.
- **Mechanical Sensor (Mandatory):** Run `node .agents/scripts/validate.mjs` at the root before finishing any task. It checks:
  1. `[1/4]` Clean Architecture `.csproj` dependency matrix
  2. `[2/4]` Backend `dotnet build --nologo -v q`
  3. `[3/4]` Backend `dotnet test --no-build --nologo -v q` (when `tests/` exists)
  4. `[4/4]` Frontend `npm run build`
- Never claim verification unless the command was actually executed and exited with code `0`.

## 7. File & Change Constraints
- Modify only files relevant to the task; do not touch `.claude/`, `.cline/`, `.clinerules`, or `CLAUDE.md`.
- Keep responses concise and report exact changed files, commands run, and observed results.
