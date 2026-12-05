# Speaking Matrix — Monorepo Agent Router

## Monorepo Map
- `apps/web/` — React 18 + Vite + TypeScript (Bulletproof React, `yarn`)
  - `apps/web/docs/` — **Template Reference (Read-Only):** `project-structure.md`, `components-styling.md`, `state-and-api.md`, `testing.md`.
  - `apps/web/AGENTS.md` — Local frontend instructions.
- `services/api/SpeakingMatrix/` — .NET 10 Clean Architecture + MediatR API (`SpeakingMatrix.sln`, `src/{Shared,Domain,Application,Infra,PersistenceFactory,Api}`, `tests/SpeakingMatrix.Application.Tests`).
  - `services/api/docs/` — **Template Reference (Read-Only)**.
  - `services/api/AGENTS.md` — Local backend instructions.
- `docs/` (Root) — **Single Source of Truth (SSOT)** for all business docs, contracts, and plans:
  - `docs/architecture.md`, `docs/design-rules.md`, `docs/specs/<feature>.md`, `docs/contracts/<feature>.json`, `docs/prototypes/<feature>.html`, `docs/plans/<feature>-fe-plan.md`, `docs/plans/<feature>-be-plan.md`, `docs/adrs/`.
- `.agents/` — Rules (`rules/`), workflows (`workflows/`), skills (`skills/`), hooks (`hooks/`), sensor (`scripts/validate.mjs`).

## Precedence & Documentation Boundary
- **Root `/docs/` ALWAYS wins** over `apps/web/docs/` or `services/api/docs/` if defaults conflict (e.g., `docs/design-rules.md` overrides template styling defaults).
- **NEVER** write business specs, contracts, prototypes, or plans into `apps/web/docs/` or `services/api/docs/`.

## Quick Commands
- **Validate all:** `node .agents/scripts/validate.mjs`
- **Backend:** `dotnet build services/api/SpeakingMatrix/SpeakingMatrix.sln --nologo -v q` | `dotnet test services/api/SpeakingMatrix/SpeakingMatrix.sln --no-build --nologo -v q` | `dotnet run --project services/api/SpeakingMatrix/src/SpeakingMatrix.Api`
- **Frontend (`apps/web/`):** `yarn dev` | `yarn check-types` | `yarn lint` | `yarn test --run` | `yarn build`

## Mandatory Trigger
- **ALWAYS read [docs/architecture.md](docs/architecture.md) BEFORE drafting a plan or creating any new module, entity, endpoint, or service.**

## Hard Invariants & Security Guardrails
1. **Zero-Tolerance Secrets:** Store `ConnectionStrings:Default`, `Jwt:AccessKey`, `Jwt:RefreshKey` only in `dotnet user-secrets` / env vars. Keep `appsettings*.json` empty `""`. Never read/print secret files (`.env*` except public `.env.example`/`.env.development`/`.env.test`, `appsettings.*.json`, `secrets.json`, `*.key`, `*.pfx`) or run `dotnet user-secrets list`.
2. **No Destructive Commands:** Never run `DROP`, `TRUNCATE`, `dotnet ef database drop`, `git push --force`, `git reset --hard`, or `Remove-Item -Recurse -Force` on project data/DB.
3. **Plan Approval Gate:** For any new feature, schema change, or multi-file refactor, write a plan in Root `docs/plans/` and wait for explicit user approval before editing source code.
   - *Fast-Track Exception:* Small tasks (1–2 files) that do NOT change DB schema or API Contract may skip Spec/Plan, but MUST still pass `validate.mjs`. **Does NOT apply** when creating a new feature folder under `apps/web/src/features/` (requires `.eslintrc.cjs` boundary update) or modifying global design tokens (`index.css` / `tailwind.config.cjs`).
4. **Contract-First:** Freeze API contracts in Root `docs/specs/` and `docs/contracts/<feature>.json` before implementing BE/FE. Never cross-import between `apps/web` and `services/api`.
5. **Database Startup & Migration Boundary:** Always use `await dbContext.Database.MigrateAsync();` (never `EnsureCreated()` or ignore `CS4014`). AI may run `dotnet ef migrations add`, but NEVER `dotnet ef database update` or `database drop`. MCP SQL Server is Read-Only (`SELECT` only).

## File Constraints
- Do not modify `.claude/`, `.cline/`, `.clinerules`, or `CLAUDE.md`.
- Do not modify `.agents/` unless explicitly instructed by the user.
- Keep `MediatR` (`12.5.0`) and `AutoMapper` (`14.0.0`) pinned to free versions.
- Run `node .agents/scripts/validate.mjs` before finishing any task.
