# Speaking Matrix — System Architecture (Single Source of Truth)

## 1. Monorepo Overview
```text
speaking-matrix/
├── contracts/
│   └── openapi.yaml                 # Single Canonical API Contract (Living Truth)
├── harness/                         # Tool-agnostic Agent Harness (hooks, checks, fixtures, policy)
├── apps/web/                        # React 18 + Vite 5 + TypeScript + Tailwind CSS 3 (Bulletproof React)
├── services/api/SpeakingMatrix/     # .NET 10 Clean Architecture + MediatR Web API
│   ├── SpeakingMatrix.sln
│   ├── src/
│   │   ├── SpeakingMatrix.Shared/             # Shared constants (UtilConstant)
│   │   ├── SpeakingMatrix.Domain/             # Entities, AggregateRoot, DomainException, Interfaces, Services, Facades
│   │   ├── SpeakingMatrix.Application/        # CQRS Commands/Queries, Handlers, Validators, DTOs, ResponseHelper
│   │   ├── SpeakingMatrix.Infra/              # ApplicationDbContext, Migrations, *Entity, AutoMapper, Repositories, JwtTokenGenerator
│   │   ├── SpeakingMatrix.PersistenceFactory/ # DatabaseFactory (MSSQL / PostgreSQL / SQLite) + EF HealthChecks
│   │   └── SpeakingMatrix.Api/                # Program.cs, Controllers, Middlewares, Swagger, Rate Limiting
│   └── tests/
│       └── SpeakingMatrix.Application.Tests/  # xUnit + Moq handler tests
└── docs/                            # PRD.md, architecture.md, sop.md, decisions/, specs/, plans/, log/
```

## 2. High-Level Topology & Data Flow
```text
[React 18 SPA (apps/web)]
   │  HTTP/JSON (Generated OpenAPI types from contracts/openapi.yaml)
   ▼
[SpeakingMatrix.Api]
   ├─ MetaFillingMiddleware (requestId, clientIp, userAgent, locale)
   ├─ ExceptionHandlingMiddleware (DomainException -> BaseResponse<object>; unhandled -> 500)
   ├─ JwtBearer Auth ([Authorize] on BaseApiController) & RateLimiter (PerIpPolicy)
   └─ Thin Controller (BaseApiController) -> IMediator.Send(Command/Query)
         │
         ▼
[SpeakingMatrix.Application]
   ├─ ValidationBehavior<TRequest, TResponse> (FluentValidation -> DomainException 400)
   └─ Handler -> IUserService / Domain Services -> I*Repository
         │
         ▼
[SpeakingMatrix.Infra + SpeakingMatrix.PersistenceFactory]
   ├─ EntityMappingProfile (AutoMapper 14.0.0: Domain Entity <-> *Entity)
   ├─ ApplicationDbContext (EF Core 10)
   └─ DatabaseFactory -> SQL Server (Dev/Prod) | SQLite / Docker MSSQL (Isolated Testing)
```

## 3. Database Schema & Auth Flow (Current State)
- **Migration:** `20261203052327_InitialCreate` in `src/SpeakingMatrix.Infra/Migrations/`.
- **Current Table:** `Users` (`Id` `uniqueidentifier` PK, `UserName` `nvarchar(max)`, `PasswordHash` `nvarchar(max)`).
- **Startup:** `Program.cs` runs `await dbContext.Database.MigrateAsync();` (never `EnsureCreated()`).
- **Auth Flow:** Custom JWT Bearer (`JwtTokenGenerator`) + `BCrypt.Net-Next` password hashing (`AuthController`: `/api/Auth/register`, `/api/Auth/login`, `/api/Auth/refresh`).

## 4. Architectural Decisions
All durable architectural decisions are indexed in [docs/decisions/INDEX.md](decisions/INDEX.md) (one ADR per file in `docs/decisions/`).
- **Secrets:** Local connection strings and JWT keys (`ConnectionStrings:Default`, `Jwt:AccessKey`, `Jwt:RefreshKey`) live only in `dotnet user-secrets` / env vars; `appsettings*.json` keep empty `""` placeholders.
- **Database:** Production/Dev uses SQL Server (`Database:Provider = "MSSQL"`). Automated local Step 5/6 verification uses an isolated `Testing` profile (SQLite via `.env.test`, or optional local Docker MSSQL).
- **Contract-First:** API contracts are frozen in [contracts/openapi.yaml](../contracts/openapi.yaml) before backend or frontend implementation.
- **Free Package Pinning:** Keep `MediatR` (`12.5.0`) and `AutoMapper` (`14.0.0`) pinned to free versions.
