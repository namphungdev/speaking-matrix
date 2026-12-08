---
trigger: glob
globs: services/api/**
description: EF Core DbContext, Entity/AutoMapper conventions, MigrateAsync mandate, and isolated Testing DB vs. remote SQL Server guardrails.
---

# EF Core & SQL Server Rules

## Schema & Mapping (Actual Template Pattern)
- EF Core persistence entities live in `SpeakingMatrix.Infra/Entities/*Entity.cs` and are registered as `DbSet<T>` in `SpeakingMatrix.Infra/Data/ApplicationDbContext.cs`.
- Map between `SpeakingMatrix.Domain/Entities/*` and `SpeakingMatrix.Infra/Entities/*Entity` in `SpeakingMatrix.Infra/Mapping/EntityMappingProfile.cs` (AutoMapper `14.0.0`).
- For SQL Server columns, avoid unbounded `nvarchar(max)` on new entities by specifying explicit max lengths/precisions via Fluent API (`OnModelCreating` or `IEntityTypeConfiguration<T>`).
- Store timestamps in UTC (`DateTimeOffset` or UTC `DateTime`) and use `.AsNoTracking()` on read-only queries.

## Database Startup & Isolated Testing Profile
- `DatabaseFactory.RegisterDatabase` in `SpeakingMatrix.PersistenceFactory` reads `Database:Provider` (`"MSSQL"`, `"PostgreSQL"`, or `"SQLite"`) and `ConnectionStrings:Default`.
- ALWAYS use `await dbContext.Database.MigrateAsync();` in `Program.cs`. NEVER use `EnsureCreated()` or ignore `CS4014`.
- Automated Step 5/6 verification uses `ASPNETCORE_ENVIRONMENT=Testing` with isolated SQLite (`.work/test-speaking-matrix.db`) or local Docker MSSQL (`docker-compose.mssql.yml`).

## Remote SQL Server Guardrail
- **AI Permitted:** `dotnet ef migrations add <MigrationName> --project src/SpeakingMatrix.Infra --startup-project src/SpeakingMatrix.Api` and executing migrations exclusively against the isolated `Testing` DB.
- **AI FORBIDDEN (Blocked with exit code 2):** NEVER run `dotnet ef database update` against remote/non-Testing databases (MonsterASP), and NEVER run `dotnet ef database drop` or destructive SQL.
