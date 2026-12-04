# Backend API Local Guide (`services/api/SpeakingMatrix`)

## Solution & Projects (`SpeakingMatrix.sln`, `.NET 10`)
- `src/SpeakingMatrix.Shared` — Shared constants (`UtilConstant`). Zero project references.
- `src/SpeakingMatrix.Domain` — `Entities/` (`AggregateRoot<T>`), `Common/` (`Result`), `Exceptions/` (`DomainException`, `InvalidUserInputException`, `TokenInvalidException`), `Interfaces/{Repository,Services,Facade}`, `Services/`, `Facades/`, `Auth/interfaces/IJwtTokenGenerator.cs`.
- `src/SpeakingMatrix.Application` — MediatR (`12.5.0`) + FluentValidation (`12.0.0`): `Commands/<Feature>/`, `Queries/<Feature>/`, `Handlers/<Feature>/`, `Validators/<Feature>/`, `Behaviors/ValidationBehavior.cs`, `DTOs/{Request,Response}/`, `Helpers/ResponseHelper.cs`, `Settings/Jwt.cs`.
- `src/SpeakingMatrix.Infra` — EF Core 10 (`ApplicationDbContext`, `Migrations/`, `Entities/*Entity.cs`), AutoMapper `14.0.0` (`Mapping/EntityMappingProfile.cs`), `Repositories/`, `Auth/JwtTokenGenerator.cs`, `Logging/Serilog*.cs`, `Extensions/InfraServiceRegistration.cs`.
- `src/SpeakingMatrix.PersistenceFactory` — `Factory/DatabaseFactory.cs` (`DatabaseProvider`: `MSSQL`, `PostgreSQL`, `SQLite`) + EF Core HealthChecks.
- `src/SpeakingMatrix.Api` — `Program.cs`, `Controllers/{BaseApiController,AuthController,UsersController}.cs`, `Middlewares/{ExceptionHandlingMiddleware,MetaFillingMiddleware}.cs`, Swagger (`Swashbuckle.AspNetCore` `10.1.0`), RateLimiter (`PerIpPolicy`), `/health`.
- `tests/SpeakingMatrix.Application.Tests` — xUnit (`2.9.2`) + Moq (`4.20.72`), `Handlers/<Feature>/*Tests.cs`.

## Conventions (Observed in Code)
- **CQRS & Controllers:** Controllers inherit `BaseApiController` (`[Authorize]`, `[ApiController]`, `InjectMetaIfMissing<T>`), use `[ApiVersion("1.0")]`, inject `IMediator`, and wrap returns with `ResponseHelper.Success(data)` / `ResponseHelper.Fail<T>(...)` (`BaseResponse<T>`).
- **Validation & Errors:** `ValidationBehavior<TRequest, TResponse>` runs FluentValidation and throws `DomainException(..., 400, errors)`. `ExceptionHandlingMiddleware` maps `DomainException` to `BaseResponse<object>` with `(int)ex.ErrorCode` and unhandled exceptions to HTTP `500`.
- **Auth:** Custom JWT Bearer (`JwtTokenGenerator`) + `BCrypt.Net-Next`; `[AllowAnonymous]` only on `AuthController.Register` and `AuthController.Login`.
- **License Pinning:** Keep `MediatR` (`12.5.0`) and `AutoMapper` (`14.0.0`) pinned to free versions.

## Commands (run in `services/api/SpeakingMatrix`)
- Build & Test: `dotnet build SpeakingMatrix.sln --nologo -v q` | `dotnet test SpeakingMatrix.sln --no-build --nologo -v q`
- Add Migration (AI permitted): `dotnet ef migrations add <Name> --project src/SpeakingMatrix.Infra --startup-project src/SpeakingMatrix.Api`
