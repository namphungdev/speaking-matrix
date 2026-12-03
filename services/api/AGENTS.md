# Backend API Agent Instructions (`services/api`)

## 1. Solution & Project Structure
- **Solution:** `services/api/SpeakingMatrix/SpeakingMatrix.sln` (`.NET 10` / `net10.0`, `ImplicitUsings: enable`, `Nullable: enable`).
- **Source (`src/`):**
  1. `SpeakingMatrix.Shared` — Shared constants (`UtilConstant`). No project references.
  2. `SpeakingMatrix.Domain` — Pure domain layer: `Entities/` (`AggregateRoot<T>`), `Common/` (`Result`), `Exceptions/` (`DomainException`, `InvalidUserInputException`, `TokenInvalidException`), `Interfaces/{Repository,Services,Facade}`, `Services/`, `Facades/`, `Auth/interfaces/IJwtTokenGenerator.cs`.
  3. `SpeakingMatrix.Application` — CQRS + MediatR (`12.5.0`): `Commands/<Feature>/`, `Queries/<Feature>/`, `Handlers/<Feature>/`, `Validators/<Feature>/` (FluentValidation `12.0.0`), `Behaviors/ValidationBehavior.cs`, `DTOs/Request/{BaseRequest,<Feature>/}`, `DTOs/Response/{BaseResponse,<Feature>/}`, `Helpers/ResponseHelper.cs`, `Settings/Jwt.cs`.
  4. `SpeakingMatrix.Infra` — Persistence & external adapters: `Data/ApplicationDbContext.cs`, `Entities/*Entity.cs`, `Mapping/EntityMappingProfile.cs` (AutoMapper `14.0.0`), `Repositories/`, `Auth/JwtTokenGenerator.cs`, `Logging/Serilog*.cs`, `Extensions/InfraServiceRegistration.cs`.
  5. `SpeakingMatrix.PersistenceFactory` — Multi-provider DB registration (`Factory/DatabaseFactory.cs`) + EF Core HealthChecks.
  6. `SpeakingMatrix.Api` — Entry point (`Program.cs`), `Controllers/`, `Middlewares/`, API Versioning (`1.0`), Swagger/OpenAPI (`Swashbuckle.AspNetCore` `10.1.0`), Rate Limiting (`PerIpPolicy`), HealthChecks (`/health`).
- **Tests (`tests/`):**
  - `SpeakingMatrix.Application.Tests` — xUnit (`2.9.2`) + Moq (`4.20.72`), structured as `Handlers/<Feature>/*Tests.cs`.

## 2. Naming & Folder Conventions
- **Commands / Queries:** `Commands/<Feature>/<Action><Entity>Command.cs`, `Queries/<Feature>/<Get...>Query.cs` (records/classes implementing `IRequest<TResponse>`).
- **Handlers:** `Handlers/<Feature>/<CommandOrQuery>Handler.cs` implementing `IRequestHandler<TRequest, TResponse>` (note: Auth handlers use `LoginHandler`, `RegisterHandler`, `RefreshTokenHandler`).
- **Validators:** `Validators/<Feature>/*Validator.cs` (`AbstractValidator<T>`), auto-executed by `ValidationBehavior<TRequest, TResponse>`.
- **DTOs:** `DTOs/Request/<Feature>/*Dto.cs` wrapped by `BaseRequest<T>`; `DTOs/Response/<Feature>/*ResponseDto.cs`.
- **Domain vs Persistence Entities:** Domain models live in `Domain/Entities/` (e.g., `User : AggregateRoot<Guid>`); EF Core table entities live in `Infra/Entities/` (e.g., `UserEntity`) and map via `EntityMappingProfile`.
- **Repository / Service / Facade:** `I<Entity>Repository` (Domain) ← `<Entity>Repository` (Infra); `I<Entity>Service` / `<Entity>Service` (Domain); `I<Entity>Facade` / `<Entity>Facade` (Domain).
- **Controllers:** Inherit `BaseApiController` (`[Authorize]`, `[ApiController]`, `InjectMetaIfMissing<T>`), `[Route("api/[controller]")]`, `[ApiVersion("1.0")]`, inject `IMediator`.

## 3. Cross-Cutting Patterns (Verified in Code)
- **Response Wrapper:** All endpoints return `BaseResponse<T>` (`code`, `Data`, `Error`, `Details`) via `ResponseHelper.Success(data)`, `ResponseHelper.Fail<T>(error, code, details)`, or `ResponseHelper.FromException<T>(ex, code)`.
- **Request Meta:** `MetaFillingMiddleware` populates `HttpContext.Items["InjectedMeta"]`; `BaseApiController.InjectMetaIfMissing` fills `RequestMeta` (`RequestId`, `ClientIp`, `UserAgent`, `Locale`).
- **Exception Handling:** `ExceptionHandlingMiddleware` catches `DomainException` (returns `BaseResponse<object>` with `(int)ex.ErrorCode`) and unhandled `Exception` (returns HTTP `500` `{ "error": "Internal Server Error" }`). `ValidationBehavior` throws `DomainException` with HTTP `400` and grouped validation errors.
- **Authentication:** Custom JWT Bearer (`JwtTokenGenerator` + `BCrypt.Net-Next`), configured via `Jwt:{Issuer,Audience,AccessKey,RefreshKey}`.
- **DB Provider (`DatabaseFactory`):** Reads `Database:Provider` (`PostgreSQL`, `MSSQL`, `SQLite`) and `ConnectionStrings:Default`. For Speaking Matrix, target `MSSQL` (SQL Server).

## 4. Database, Migrations & Package Rules
- **EF Core Migration Commands** (run in `services/api/SpeakingMatrix`):
  - Add migration:
    `dotnet ef migrations add <MigrationName> --project src/SpeakingMatrix.Infra --startup-project src/SpeakingMatrix.Api --output-dir Data/Migrations`
  - Apply migration:
    `dotnet ef database update --project src/SpeakingMatrix.Infra --startup-project src/SpeakingMatrix.Api`
- **DDL & MCP Rules:** All schema changes must go through EF Core Migrations (never manual DDL). MCP SQL Server is strictly Read-Only (`SELECT` / schema inspection only).
- **License Pinning:** Keep `MediatR` (`12.5.0`) and `AutoMapper` (`14.0.0`) pinned to their free versions; do NOT upgrade to newer commercial versions.

## 5. Verification
- Run from repo root: `node .agents/scripts/validate.mjs` (Clean Architecture check, `dotnet build`, `dotnet test`, `npm run build`).
- Run directly in `services/api/SpeakingMatrix`: `dotnet build --nologo -v q` and `dotnet test --no-build --nologo -v q`.
