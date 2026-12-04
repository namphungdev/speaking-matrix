---
name: np-plan-feature
description: Contract-First feature specification and implementation planning for Clean Architecture .NET + React/Vite monorepos. Use when designing a new feature, defining API contracts, modeling SQL Server schemas, mapping UI states, or preparing a plan before Human Gate 1 approval.
---

# NP Plan Feature (Contract-First Spec & Plan)

## 1. Context Discovery
- Read `docs/architecture.md` and `services/api/AGENTS.md` to obtain the actual solution name, `<Project>` root namespace, and layer paths.
- Inspect existing `Infra` entities, `ApplicationDbContext`, `Api` controllers, and `apps/web/src/` components to avoid duplication.

## 2. Create or Update Feature Spec
- Check `docs/specs/`:
  - New feature: create `docs/specs/<NNN>-<feature-slug>.md` (zero-padded 3-digit sequence).
  - Existing feature upgrade: update the existing living spec file directly (never create a duplicate).
- Freeze all 3 mandatory sections in the spec:
  1. **Domain & SQL Server Schema:** Separate `<Project>.Domain` models from `<Project>.Infra` `*Entity` persistence models. Define relationships, FKs, indexes, `HasMaxLength`/`HasPrecision`, and UTC timestamps. Never mirror flat UI shapes directly as DB tables.
  2. **API Contract:** Specify HTTP method, route, auth (`[Authorize]` / `[AllowAnonymous]`), **Auth Context** (claims/meta extracted server-side via JWT/`InjectMetaIfMissing<T>`, never trusted from client body), `BaseRequest<T>` payload (if used), `BaseResponse<T>` JSON response using **`camelCase`** keys (`code`, `data`, `error`, `details`), FluentValidation rules, and `DomainException` / `ValidationBehavior` error codes.
  3. **UI State Mapping:** Map each Figma / `prototype.html` region to exact JSON response fields and define all 4 states (`loading`, `empty`, `error`, `success`).

## 3. Create Implementation Plan
- Write `docs/plans/<YYYY-MM-DD>-<feature-slug>.md` listing:
  - Exact files to create/edit in 6+1 order: `Shared` → `Domain` → `Infra` → `PersistenceFactory` → `Application` → `Api` → `Application.Tests`.
  - Exact EF Core migration name (if schema changes).
  - Exact Frontend files in order: `src/services/` → `src/hooks/` → `src/components/`.
  - Verification checklist (unit tests, Swagger smoke tests, browser states).

## 4. Human Gate 1 (HARD STOP)
- Present a concise summary of the Contract and Plan.
- Stop and wait for explicit user approval (e.g. *"Approve"*, *"Làm BE trước"*, or *"Làm FE Mock trước"*).
