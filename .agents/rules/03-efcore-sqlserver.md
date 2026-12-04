---
trigger: glob
globs: services/api/**
description: EF Core DbContext, Entity/AutoMapper conventions, MigrateAsync mandate, and MonsterASP SQL Server guardrails.
---

# EF Core & SQL Server Rules

## Schema & Mapping (Actual Template Pattern)
- EF Core persistence entities live in `SpeakingMatrix.Infra/Entities/*Entity.cs` and are registered as `DbSet<T>` in `SpeakingMatrix.Infra/Data/ApplicationDbContext.cs`.
- Map between `SpeakingMatrix.Domain/Entities/*` and `SpeakingMatrix.Infra/Entities/*Entity` in `SpeakingMatrix.Infra/Mapping/EntityMappingProfile.cs` (AutoMapper `14.0.0`).
- For SQL Server columns, avoid unbounded `nvarchar(max)` on new entities by specifying explicit max lengths/precisions via Fluent API (`OnModelCreating` or `IEntityTypeConfiguration<T>`) or column configuration.
- Store timestamps in UTC (`DateTimeOffset` or UTC `DateTime`) and use `.AsNoTracking()` on read-only queries.

## Database Startup & Provider
- `DatabaseFactory.RegisterDatabase` in `SpeakingMatrix.PersistenceFactory` reads `Database:Provider` (`"MSSQL"`) and `ConnectionStrings:Default`.
- ALWAYS use `await dbContext.Database.MigrateAsync();` in `Program.cs`.
- **STRICTLY FORBIDDEN:** Never use `EnsureCreated()` or `EnsureCreatedAsync()`, and never ignore async warnings (`CS4014`).

## Remote SQL Server Guardrail (MonsterASP)
- **AI Agent Permitted Action:** Generate migration code locally inside `services/api/SpeakingMatrix`:
  `dotnet ef migrations add <MigrationName> --project src/SpeakingMatrix.Infra --startup-project src/SpeakingMatrix.Api`
- **AI Agent FORBIDDEN Actions:**
  - NEVER run `dotnet ef database update`.
  - NEVER run `dotnet ef database drop` or execute destructive SQL against the remote server.
- After generating a migration, inspect `Up()`/`Down()` in `src/SpeakingMatrix.Infra/Migrations/`, verify `dotnet build` passes, and hand off the exact `dotnet ef database update` command to the user.
