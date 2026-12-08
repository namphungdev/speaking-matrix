---
id: "0001"
title: "Clean Architecture .NET 10 Backend, Bulletproof React Frontend, Package Pinning & Isolated Test DB"
status: draft
date: "2026-12-08"
supersedes: null
---

# ADR 0001: Clean Architecture .NET 10 Backend, Bulletproof React Frontend, Package Pinning & Isolated Test DB

## Context
Speaking Matrix is a full-stack monorepo combining a React 18 + Vite + TypeScript frontend (`apps/web`) and a .NET 10 Web API backend (`services/api/SpeakingMatrix`). To preserve long-term maintainability, avoid commercial license drift, and allow automated Step 5/6 verification without touching remote MonsterASP SQL Server databases, core stack and boundary invariants must be recorded formally.

## Decision
1. **Backend 6-Layer Dependency Matrix:** Enforce `Shared -> Domain -> Application -> Infra / PersistenceFactory -> Api`. `Domain` must not reference EF Core or AspNetCore; `Application` must not reference `Infra`, `PersistenceFactory`, `Api`, or `Microsoft.AspNetCore.Mvc`.
2. **Free License Pinning:** Keep `MediatR` pinned to `12.5.0` and `AutoMapper` pinned to `14.0.0`.
3. **Frontend Unidirectional Architecture:** Enforce Bulletproof React boundaries (`shared -> features -> app`), zero cross-feature imports, no feature barrel files, and mandatory `apps/web/.eslintrc.cjs` zone registration per feature.
4. **Canonical Contract-First API:** Freeze all FE–BE contracts in `contracts/openapi.yaml`; generate FE types via pinned OpenAPI tooling; keep backend Domain/Application entities decoupled from API boundary DTOs; never allow Swagger/OpenAPI code-first tools to overwrite `contracts/openapi.yaml`.
5. **Isolated Testing Database:** Automated Step 5/6 migrations, integration tests, and E2E tests execute exclusively against an isolated `Testing` profile (SQLite via `.env.test` or optional local Docker MSSQL). Agents are strictly blocked from running `dotnet ef database update` against remote/non-Testing environments.

## Consequences
- **Positive:** Deterministic 0-token boundary enforcement via `harness/checks/arch-boundaries.mjs` and ESLint; zero risk to remote dev/staging databases during automated E2E runs.
- **Trade-offs / Risks:** Minor mapping boilerplate between Domain entities and API boundary DTOs; SQLite tests may occasionally need Docker MSSQL verification for SQL Server-specific migrations.
- **Mechanical Enforcement (`harness/policy.yaml`):** Verified by `harness/checks/arch-boundaries.mjs`, `harness/hooks/pre-tool-use.mjs`, and `apps/web/.eslintrc.cjs`.
