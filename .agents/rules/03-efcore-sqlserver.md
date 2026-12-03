---
trigger: glob
globs: services/api/**
description: EF Core Fluent API standards, MigrateAsync mandate, and strict MonsterASP remote SQL Server safety guardrails.
---

# EF Core & SQL Server Rules

## Schema & Mapping
- Configure all entities using `IEntityTypeConfiguration<T>` classes in `SpeakingMatrix.Infrastructure/Persistence/Configurations/`. Avoid polluting `SpeakingMatrix.Domain` entities with EF Data Annotations.
- Explicitly define `HasMaxLength(...)` for string columns and `HasPrecision(...)` for decimal columns to avoid unbounded `nvarchar(max)` or silent truncation in SQL Server.
- Store timestamps in UTC (`DateTimeOffset` or UTC `DateTime`).
- Use `.AsNoTracking()` on all read-only queries.

## Database Startup Rule
- ALWAYS use `await dbContext.Database.MigrateAsync();` when applying migrations programmatically.
- **STRICTLY FORBIDDEN:** Never use `EnsureCreated()` or `EnsureCreatedAsync()`, and never ignore async warnings (`CS4014`).

## Remote SQL Server Guardrail (MonsterASP)
- The development database is a **remote SQL Server instance on MonsterASP**.
- **AI Agent Permitted Action:** You MAY generate migration code locally using:
  `dotnet ef migrations add <MigrationName> --project services/api/SpeakingMatrix/SpeakingMatrix.Infrastructure --startup-project services/api/SpeakingMatrix/SpeakingMatrix.Api`
- **AI Agent FORBIDDEN Actions:**
  - NEVER run `dotnet ef database update`.
  - NEVER run `dotnet ef database drop` or execute destructive SQL against the remote server.
- Whenever a new migration is created, inspect the generated `Up()` and `Down()` methods, verify the solution builds, and hand off the exact `dotnet ef database update` command for the user to run manually.