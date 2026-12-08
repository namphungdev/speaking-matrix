---
trigger: glob
globs: services/api/**
description: .NET 10 Clean Architecture dependency boundaries, MediatR CQRS conventions, validation, and BaseResponse standards.
---

# Backend Clean Architecture & MediatR Rules

## Project Dependency Direction (Strict 6-Layer Matrix)
1. `SpeakingMatrix.Shared`: Shared constants (`UtilConstant`). Zero project references.
2. `SpeakingMatrix.Domain`: Entities (`AggregateRoot<T>`), `Result`, `DomainException`, Interfaces (`Repository`, `Services`, `Facade`, `IJwtTokenGenerator`), Domain Services, Facades. May ONLY reference `Shared` (no EF Core, no AspNetCore).
3. `SpeakingMatrix.Application`: CQRS `Commands/<Feature>/`, `Queries/<Feature>/`, `Handlers/<Feature>/`, `Validators/<Feature>/`, `Behaviors/ValidationBehavior.cs`, `DTOs/{Request,Response}/`, `Helpers/ResponseHelper.cs`. Forbidden: `Infra`, `PersistenceFactory`, `Api`, `Microsoft.AspNetCore.Mvc`.
4. `SpeakingMatrix.Infra`: `ApplicationDbContext`, `Migrations/`, `Entities/*Entity.cs`, `Mapping/EntityMappingProfile.cs` (AutoMapper `14.0.0`), `Repositories/`, `Auth/JwtTokenGenerator.cs`, `Logging/`. Forbidden: `Api`.
5. `SpeakingMatrix.PersistenceFactory`: `DatabaseFactory` (`MSSQL` / `PostgreSQL` / `SQLite`) + EF HealthChecks. Forbidden: `Api`.
6. `SpeakingMatrix.Api`: Thin Controllers (`BaseApiController`), Middlewares (`ExceptionHandlingMiddleware`, `MetaFillingMiddleware`), `Program.cs`.

## CQRS, Validation & Response Conventions
- Every mutating operation is a `Command` in `Commands/<Feature>/`; every read operation is a `Query` in `Queries/<Feature>/`.
- Controllers inherit `BaseApiController` (`[Authorize]`, `InjectMetaIfMissing<T>`), dispatch via `IMediator.Send(request, cancellationToken)`, and wrap responses using `ResponseHelper.Success(data)` / `ResponseHelper.Fail<T>(...)` (`BaseResponse<T>`).
- Validate inputs with FluentValidation in `Validators/<Feature>/`; `ValidationBehavior` throws `DomainException(..., 400, errors)`, handled by `ExceptionHandlingMiddleware`.
- Never expose Domain or Infra entities directly from endpoints; always return explicit Response DTOs.
- Keep `MediatR` (`12.5.0`) and `AutoMapper` (`14.0.0`) pinned to free versions.

## Build Verification
- After backend edits, verify with:
  `dotnet build services/api/SpeakingMatrix/SpeakingMatrix.sln --nologo -v q`
  `dotnet test services/api/SpeakingMatrix/SpeakingMatrix.sln --no-build --nologo -v q`
