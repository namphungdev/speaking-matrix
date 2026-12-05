---
name: np-plan-feature
description: Contract-First feature specification and implementation planning for Clean Architecture .NET + React/Vite/TypeScript (Bulletproof React) monorepos. Use when designing a new feature, defining API contracts, running Prototype-vs-Contract gap checks, modeling SQL Server schemas, or preparing FE/BE plans before Human Gate 1 approval.
---

# NP Plan Feature (Contract-First Spec & Plan)

## 1. Context Discovery
- Read `docs/architecture.md`, `services/api/AGENTS.md`, and `apps/web/AGENTS.md` to obtain the actual solution name, `<Project>` root namespace, and Bulletproof React conventions.
- Read `apps/web/docs/` (`project-structure.md`, `components-styling.md`, `state-and-api.md`, `testing.md`) as **read-only reference**; Root `/docs/` always wins on conflict.
- Inspect existing `Infra` entities, `ApplicationDbContext`, `Api` controllers, and `apps/web/src/features/` to avoid duplication.

## 2. Create or Update Feature Spec & Contract
- Freeze business & contract artifacts in **Root `/docs/`**:
  - Spec: `docs/specs/<feature>.md` (update existing living spec if upgrading an existing feature).
  - API Contract: `docs/contracts/<feature>.json` (Contract-First, independent of DB tables).
  - Prototype (if visual/new screen): `docs/prototypes/<feature>.html` (reference only, never copy-pasted into `src/`).
- Freeze all 3 mandatory sections:
  1. **Domain & SQL Server Schema:** Separate `<Project>.Domain` models from `<Project>.Infra` `*Entity` persistence models (FKs, indexes, `HasMaxLength`/`HasPrecision`, UTC timestamps).
  2. **API Contract (`camelCase` JSON):** Method, route, auth (`[Authorize]` / `[AllowAnonymous]`), **Auth Context** (claims/meta extracted server-side via JWT/`InjectMetaIfMissing<T>`), `BaseRequest<T>` / `BaseResponse<T>` (`code`, `data`, `error`, `details`), FluentValidation rules, and `DomainException` error codes.
  3. **UI State Mapping & Gap Check:** Compare `docs/prototypes/<feature>.html` against `docs/contracts/<feature>.json`, flag extra/missing fields, and define all 4 UI states (**Default / Loading / Empty / Error** + browser hardware errors if using Mic/Speech).

## 3. Create Implementation Plans
- Write `docs/plans/<feature>-be-plan.md` (if BE changes): 6+1 order (`Shared` → `Domain` → `Infra` → `PersistenceFactory` → `Application` → `Api` → `Application.Tests`) + exact EF Core migration name.
- Write `docs/plans/<feature>-fe-plan.md` (if FE changes):
  - Gap Check results.
  - Component breakdown & state plan (`apps/web/src/features/<feature>/`, `kebab-case`, no barrel files).
  - Exact `import/no-restricted-paths` zone to add in `apps/web/.eslintrc.cjs`.
  - Typed API layer (`src/features/<feature>/api/`: TS types + Zod + Axios + TanStack Query).
  - Browser/Hardware hooks placement (`src/lib/` or `src/hooks/`).

## 4. Human Gate 1 (HARD STOP)
- Present a concise summary of the Gap Check, Contract, and Plan(s).
- Stop and wait for explicit user approval (*"Approve"*, *"Làm BE trước"*, or *"Làm FE Mock trước"*).
