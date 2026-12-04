# Speaking Matrix — Monorepo Agent Router

## Monorepo Map
- `apps/web/` — React 18 + Vite 5 + Tailwind CSS 3 SPA
  - `src/services/` — HTTP client & mock data boundary
  - `specs/prototype.html` — Living UI design spec
  - `AGENTS.md` — Local frontend instructions
- `services/api/SpeakingMatrix/` — .NET 10 Clean Architecture + MediatR API
  - `SpeakingMatrix.sln` — Solution root
  - `src/SpeakingMatrix.Shared/` — Shared constants
  - `src/SpeakingMatrix.Domain/` — Entities, Interfaces, Domain Services & Facades
  - `src/SpeakingMatrix.Application/` — MediatR Commands/Queries, Handlers, Validators, DTOs
  - `src/SpeakingMatrix.Infra/` — EF Core `ApplicationDbContext`, Migrations, AutoMapper, Repositories, JWT
  - `src/SpeakingMatrix.PersistenceFactory/` — `DatabaseFactory` (`MSSQL`, `PostgreSQL`, `SQLite`)
  - `src/SpeakingMatrix.Api/` — Controllers, Middlewares, `Program.cs`, Swagger
  - `tests/SpeakingMatrix.Application.Tests/` — xUnit + Moq handler tests
  - `../AGENTS.md` — Local backend instructions
- `docs/` — Single Source of Truth (`architecture.md`, `specs/`, `plans/`, `adrs/`)
- `.agents/` — Rules (`rules/`), workflows (`workflows/`), skills (`skills/`), hooks (`hooks/`), sensor (`scripts/validate.mjs`)

## Quick Commands
- **Validate all:** `node .agents/scripts/validate.mjs`
- **Backend build:** `dotnet build services/api/SpeakingMatrix/SpeakingMatrix.sln --nologo -v q`
- **Backend test:** `dotnet test services/api/SpeakingMatrix/SpeakingMatrix.sln --no-build --nologo -v q`
- **Backend run:** `dotnet run --project services/api/SpeakingMatrix/src/SpeakingMatrix.Api`
- **Frontend dev/build:** `npm --prefix apps/web run dev` | `npm --prefix apps/web run build`

## Mandatory Trigger
- **ALWAYS read [docs/architecture.md](docs/architecture.md) BEFORE drafting a plan or creating any new module, entity, endpoint, or service.**

## Hard Invariants
1. **Zero-Tolerance Secrets:** Store `ConnectionStrings:Default`, `Jwt:AccessKey`, `Jwt:RefreshKey` only in `dotnet user-secrets` / env vars. Keep `appsettings*.json` empty `""`. Never read `secrets.json`, run `dotnet user-secrets list`, or print secrets.
2. **Plan Approval Gate:** For any new feature, schema change, or multi-file refactor, write a plan and wait for explicit user approval before editing source code.
   - *Fast-Track Exception:* Small tasks (1–2 files) that do NOT change DB schema or API Contract may skip Spec/Plan, but MUST still pass `validate.mjs`.
3. **Contract-First:** Freeze API contracts in `docs/specs/<NNN>-<feature-slug>.md` before implementing BE/FE. Never cross-import between `apps/web` and `services/api`.
4. **Database Startup:** Always use `await dbContext.Database.MigrateAsync();`. Never use `EnsureCreated()` / `EnsureCreatedAsync()` or ignore `CS4014`.
5. **Migration Boundary (MonsterASP SQL Server):** AI may run `dotnet ef migrations add`, but NEVER `dotnet ef database update` or `database drop`. User applies migrations manually. MCP SQL Server is Read-Only (`SELECT` only).

## File Constraints
- Do not modify `.claude/`, `.cline/`, `.clinerules`, or `CLAUDE.md`.
- Keep `MediatR` (`12.5.0`) and `AutoMapper` (`14.0.0`) pinned to free versions.
- Run `node .agents/scripts/validate.mjs` before finishing any task.
