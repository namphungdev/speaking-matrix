---
trigger: glob
globs: services/api/**
description: .NET 10 Clean Architecture dependency boundaries, MediatR CQRS conventions, validation, and API response standards.
---

# Backend Clean Architecture & MediatR Rules

## Project Dependency Direction (Strict)
1. `SpeakingMatrix.Domain`: Entities, Value Objects, Domain Events, Enums, Domain Exceptions. **Zero external dependencies** (no EF Core, no ASP.NET Core, no MediatR).
2. `SpeakingMatrix.Application`: CQRS Commands/Queries, Handlers, DTOs, Validators, Interfaces (`IApplicationDbContext`, service abstractions). Depends ONLY on `Domain`.
3. `SpeakingMatrix.Infrastructure`: EF Core `DbContext`, Entity Configurations, Migrations, Identity, external integrations, `DependencyInjection.cs`. Depends on `Application` (and `Domain`).
4. `SpeakingMatrix.Api`: Thin Controllers, Middleware, `Program.cs`, DI wiring. Depends on `Application` and `Infrastructure`.

## CQRS & MediatR Conventions
- Organize features in `SpeakingMatrix.Application/Features/<FeatureName>/` with clear separation between `Commands/` and `Queries/`.
- Every mutating operation is a `Command`; every read operation is a `Query`.
- Controllers MUST stay thin: bind input, dispatch via `ISender.Send(request, cancellationToken)`, and map the result to an `ActionResult`. Zero business logic or direct `DbContext` access in Controllers.
- Always propagate `CancellationToken` through Controllers, MediatR Handlers, and EF Core async calls.
- Never expose Domain entities directly from API endpoints; always return explicit DTOs matching the agreed API Contract.

## Validation & Error Handling
- Validate all incoming Commands/Queries at the Application boundary (e.g., FluentValidation pipeline behavior or explicit guard checks).
- Return consistent HTTP status codes and structured error responses (`ProblemDetails` / standardized API error shape) — never leak raw stack traces or SQL exceptions to clients.

## Build Verification
- After backend edits, verify with:
  `dotnet build services/api/SpeakingMatrix/SpeakingMatrix.slnx`