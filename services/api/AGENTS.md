# Backend API Local Guide (`services/api/SpeakingMatrix`)

## 1. Solution & 6-Layer Clean Architecture (`SpeakingMatrix.sln`, `.NET 10`)
- `src/SpeakingMatrix.Shared` — Shared constants (`UtilConstant`). Zero project references.
- `src/SpeakingMatrix.Domain` — `Entities/` (`AggregateRoot<T>`), `Common/` (`Result`), `Exceptions/` (`DomainException`, `InvalidUserInputException`, `TokenInvalidException`), `Interfaces/{Repository,Services,Facade}`, `Services/`, `Facades/`, `Auth/interfaces/IJwtTokenGenerator.cs`. May ONLY reference `Shared` (no EF Core, no AspNetCore).
- `src/SpeakingMatrix.Application` — MediatR (`12.5.0`) + FluentValidation (`12.0.0`): `Commands/<Feature>/`, `Queries/<Feature>/`, `Handlers/<Feature>/`, `Validators/<Feature>/`, `Behaviors/ValidationBehavior.cs`, `DTOs/{Request,Response}/`, `Helpers/ResponseHelper.cs`, `Settings/Jwt.cs`. Must not reference `Infra`, `PersistenceFactory`, `Api`, or `Microsoft.AspNetCore.Mvc`.
- `src/SpeakingMatrix.Infra` — EF Core 10 (`ApplicationDbContext`, `Migrations/`, `Entities/*Entity.cs`), AutoMapper `14.0.0` (`Mapping/EntityMappingProfile.cs`), `Repositories/`, `Auth/JwtTokenGenerator.cs`, `Logging/Serilog*.cs`, `Extensions/InfraServiceRegistration.cs`. Must not reference `Api`.
- `src/SpeakingMatrix.PersistenceFactory` — `Factory/DatabaseFactory.cs` (`DatabaseProvider`: `MSSQL`, `PostgreSQL`, `SQLite`) + EF Core HealthChecks. Must not reference `Api`.
- `src/SpeakingMatrix.Api` — `Program.cs`, `Controllers/{BaseApiController,AuthController,UsersController}.cs`, `Middlewares/{ExceptionHandlingMiddleware,MetaFillingMiddleware}.cs`, Swagger (`Swashbuckle.AspNetCore` `10.1.0`), RateLimiter (`PerIpPolicy`), `/health`.
- `tests/SpeakingMatrix.Application.Tests` — xUnit (`2.9.2`) + Moq (`4.20.72`) + Coverlet (`6.0.2`).

## 2. Contract-First & Coding Conventions
- **Canonical Contract:** API boundaries MUST match [contracts/openapi.yaml](../../contracts/openapi.yaml). Keep internal `Domain` and `Application` models decoupled from API boundary DTOs, with explicit mapping at the API layer.
- **No Reverse Overwrite:** Code-first `AddOpenApi()` / `Swashbuckle` in `Program.cs` is strictly read-only runtime docs and MUST NEVER overwrite `contracts/openapi.yaml`.
- **CQRS & Envelope:** Controllers inherit `BaseApiController` (`[Authorize]`, `[ApiController]`, `InjectMetaIfMissing<T>`), use `[ApiVersion("1.0")]`, dispatch via `IMediator`, and return `ResponseHelper.Success(data)` / `ResponseHelper.Fail<T>(...)` (`BaseResponse<T>` in `camelCase`).
- **Validation & Security:** `ValidationBehavior<TRequest, TResponse>` runs FluentValidation -> `DomainException(..., 400, errors)`. Enforce AuthN/AuthZ and resource ownership checks (anti-IDOR) on every endpoint; `[AllowAnonymous]` only on `AuthController.Register` and `AuthController.Login`. Never log secrets or PII.
- **Free Package Pinning:** Keep `MediatR` (`12.5.0`) and `AutoMapper` (`14.0.0`) pinned to free versions. Zero `#pragma warning disable` (`[BS-1]`).

## 3. Isolated Local Testing Database Profile (Step 5 & Step 6)
- **Default Testing Provider (SQLite via `.env.test`):** Use `ASPNETCORE_ENVIRONMENT=Testing` with `Database__Provider=SQLite` and disposable `ConnectionStrings__Default=Data Source=.work/test-speaking-matrix.db` (zero real secrets) so Step 5 integration/serialization tests and Step 6 E2E runs execute `await dbContext.Database.MigrateAsync();` cleanly against a local disposable DB.
- **Optional SQL Server Fidelity Mode:** For SQL Server-specific migration verification, boot the local disposable container via `docker compose -f docker-compose.mssql.yml up -d` with dummy local test credentials in `.env.test`.
- **Remote Database Prohibition (Enforced by Layer 2 Hook):** NEVER run `dotnet ef database update` against remote/Development/Production databases (e.g., MonsterASP), and NEVER run `dotnet ef database drop`. Always hand off remote migration apply commands to the Human.

## 4. Commands (run inside `services/api/SpeakingMatrix`)
- **Build & Test:** `dotnet build SpeakingMatrix.sln --nologo -v q` | `dotnet test SpeakingMatrix.sln --no-build --nologo -v q`
- **Add Migration (AI permitted):** `dotnet ef migrations add <Name> --project src/SpeakingMatrix.Infra --startup-project src/SpeakingMatrix.Api`
- **Apply Migration to Isolated Local Testing DB ONLY:** Set `ASPNETCORE_ENVIRONMENT=Testing` + local SQLite/Docker connection string before running tests or local server startup (`MigrateAsync()`).
