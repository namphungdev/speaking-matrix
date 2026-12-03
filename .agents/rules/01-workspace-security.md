---
trigger: always_on
description: Monorepo topology, secret protection guardrails, Contract-First discipline, and mandatory Plan Approval Gate.
---

# Workspace & Security Guardrails

## Monorepo Topology
- `apps/web`: Frontend (React 18, Vite, Tailwind CSS, JavaScript/JSX).
- `services/api/SpeakingMatrix`: Backend (.NET 10 ASP.NET Core Web API, Clean Architecture, MediatR, EF Core, SQL Server). Solution file: `SpeakingMatrix.slnx`.
- `docs/`: Specs, API contracts, and implementation plans.
- `.agents/`: Agent harness (`rules/`, `workflows/`, `skills/`, `hooks/`, `scripts/`).

## Secret Management (Zero-Tolerance)
- All sensitive local configuration (`ConnectionStrings:Default`, `Jwt:AccessKey`, `Jwt:RefreshKey`) is stored exclusively via `dotnet user-secrets` outside the repository.
- `appsettings.json` and `appsettings.Development.json` MUST keep only structural keys with empty string values (`""`) for secrets.
- NEVER hardcode, commit, log, or echo connection strings, JWT keys, passwords, or tokens in code, diffs, terminal output, or chat responses.
- NEVER read or dump `secrets.json` from `%APPDATA%\Microsoft\UserSecrets` or run `dotnet user-secrets list` to print secret values.

## Workflow & Approval Gates
- **Contract-First:** Before implementing any cross-stack feature, define and freeze the API contract (routes, HTTP methods, request/response DTO shapes, status codes).
- **Plan Approval Gate (HARD STOP):** For any new feature, schema change, or multi-file refactor, you MUST present a written implementation plan and wait for explicit user approval before modifying application code.
- **No Unsolicited Changes:** Do not refactor unrelated files, switch languages (e.g., JS to TS), or add NuGet/npm packages without stating the reason in the approved plan.
- **Harness Compatibility:** Respect existing hooks in `.agents/hooks.json` (`pre-tool-guard.mjs`, `post-edit-format.mjs`, `stop-verify-gate.mjs`).