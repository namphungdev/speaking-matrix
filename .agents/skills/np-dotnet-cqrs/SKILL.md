---
name: np-dotnet-cqrs
description: Implements a full .NET Clean Architecture + MediatR CQRS vertical slice across Shared, Domain, Infra, PersistenceFactory, Application, Api, and xUnit Application.Tests. Use when building backend endpoints, handlers, validators, EF Core entities, or migrations matching an approved spec.
---

# NP .NET CQRS Vertical Slice

## 1. Pre-Flight & Contract Drift Guard
- Read `docs/architecture.md`, `services/api/AGENTS.md`, `docs/specs/<feature>.md`, **`docs/contracts/<feature>.json`** (sole Contract SSOT), and `docs/plans/<feature>-be-plan.md`.
- **No Contract Drift:** Routes, HTTP methods, `camelCase` DTO fields, `BaseResponse<T>` (`{ code, data, error, details }`) envelopes, and error status codes MUST match `docs/contracts/<feature>.json` 100% (never use `ProblemDetails`). If a contract change is needed, stop and update `docs/contracts/<feature>.json` with user approval first.

## 2. Layer-by-Layer Implementation
Implement strictly in dependency order using `<Project>` from `services/api/AGENTS.md`:
1. **`<Project>.Domain`:** Add/update Domain entities (`AggregateRoot<T>`), enums, domain rules, and repository/service interfaces (zero external dependencies).
2. **`<Project>.Infra` (& `<Project>.PersistenceFactory` if DI changes):**
   - Add/update `*Entity` in `Entities/`, register `DbSet` + Fluent API constraints (`HasMaxLength`, `HasPrecision`, UTC) in `ApplicationDbContext`.
   - Add mapping in `EntityMappingProfile` (AutoMapper `14.0.0`).
   - Implement Repository (`I*Repository`) and register DI services.
3. **`<Project>.Application`:**
   - Add `DTOs/Request/<Feature>/` and `DTOs/Response/<Feature>/`.
   - Add `Commands/<Feature>/` or `Queries/<Feature>/`.
   - Add FluentValidation `Validators/<Feature>/*Validator.cs`.
   - Add `Handlers/<Feature>/*Handler.cs` propagating `CancellationToken` and using `.AsNoTracking()` for read-only queries.
4. **`<Project>.Api`:** Add thin Controller inheriting `BaseApiController`, calling `IMediator.Send(...)`, using `InjectMetaIfMissing<T>`, and wrapping returns with `ResponseHelper.Success` / `ResponseHelper.Fail` (`BaseResponse<T>`).
5. **`<Project>.Application.Tests`:** Add xUnit + Moq unit tests for Handlers and Validators covering success, not-found/empty, and validation/domain exception cases.

## 3. EF Core Migration & Human Gate 2
- If schema changed, run in the solution directory:
  `dotnet ef migrations add <MigrationName> --project src/<Project>.Infra --startup-project src/<Project>.Api`
- Inspect generated `Up()` / `Down()` methods.
- Run `dotnet build` and `dotnet test`.
- If a migration was generated, hand off the exact `dotnet ef database update --project src/<Project>.Infra --startup-project src/<Project>.Api` command and stop at **Human Gate 2** for user execution and Swagger verification.
