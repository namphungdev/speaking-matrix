# Frontend & Backend Planning Rules (`np-plan`)

Apply ONLY the section matching the active `task_type` (`frontend` or `backend`). Never combine both into a single plan.

## A. Frontend Planning Rules (`task_type: frontend`, `sop_step: step-4`)

1. **Authoritative Inputs:**
   - Read `apps/web/AGENTS.md`, `docs/specs/<###-feature>/spec.md`, `contracts/openapi.yaml`, `docs/specs/_shared/DESIGN.md`, and the approved Stitch screens via Stitch MCP (`get_screen` using `stitch_project_id` / `stitch_screen_ids`).
   - Confirm generated TypeScript types and mock fixtures from Step 3 exist and are current.
2. **Architecture & Boundary Compliance:**
   - Enforce unidirectional flow (`shared -> features -> app`); zero cross-feature imports and zero barrel `index.ts` files inside feature folders.
   - If creating a new feature folder under `apps/web/src/features/<feature-name>/`, include an explicit task to register its `import/no-restricted-paths` zone in `apps/web/.eslintrc.cjs`.
   - Isolate browser/hardware APIs (Web Speech API, MediaRecorder, AudioContext, storage) inside `apps/web/src/lib/` or `apps/web/src/hooks/`, never inside feature `api/` modules.
3. **Contract-First & Visual Fidelity:**
   - Plan direct imports from the generated OpenAPI types module; forbid hand-written duplicate API DTO interfaces.
   - Plan idiomatic production components translating the Stitch MCP layout using `docs/specs/_shared/DESIGN.md`, repository design tokens, and shared UI primitives (forbid raw Stitch HTML or inline style copy-paste).
   - Plan all 5 required UI states (Populated Data, Empty, Loading skeletons, Error with retry mapped to contract error envelope, Validation/Modals/Forms) plus MSW mock handlers and component tests covering every state.
4. **Verification Commands:**
   - Resolve exact typecheck, lint, test, and build commands from `apps/web/AGENTS.md` (plus `harness/checks/run-all.mjs`).

## B. Backend & Database Planning Rules (`task_type: backend`, `sop_step: step-5`)

1. **Authoritative Inputs:**
   - Read `services/api/AGENTS.md`, `docs/architecture.md`, `docs/decisions/INDEX.md`, `contracts/openapi.yaml`, and `.work/<###-feature>/db-design.md`.
   - If `.work/<###-feature>/db-design.md` is missing, **HALT** and ask the Human to confirm or reconstruct the approved DB design before planning migrations.
2. **Persist Ephemeral DB Design Summary:**
   - Copy a concise, permanent summary of `.work/<###-feature>/db-design.md` (tables, columns, types/lengths, indexes, constraints, backfill defaults, Two-Step Migration wave status) directly into the plan file so schema intent survives `.work/` cleanup in Step 6.
3. **Clean Architecture & Contract Decoupling:**
   - Enforce 6-layer dependency direction verified by `arch-boundaries` (`Shared -> Domain -> Application -> Infra / PersistenceFactory -> Api`).
   - Keep internal Domain Entities and Application Models decoupled from generated/wire API DTOs, with explicit mapping at the API Boundary layer.
   - Keep code-first Swagger/OpenAPI strictly read-only (never overwrite `contracts/openapi.yaml`).
   - Respect pinned free library versions (`MediatR 12.5.0`, `AutoMapper 14.0.0`).
4. **Database Safety, Security & Runtime Serialization:**
   - Plan migrations via `MigrateAsync()` tested exclusively on the isolated local Testing DB (`ASPNETCORE_ENVIRONMENT=Testing`, SQLite via `.env.test`). Never plan `EnsureCreated()` or remote DB updates.
   - For destructive removals, plan **Two-Step Migration** (`Wave 1`: nullable + remove validation; `Wave 2`: separate post-soak drop PR).
   - Plan explicit AuthN/AuthZ attributes, server-side ownership checks (anti-IDOR), FluentValidation boundary rules, structured logging (zero secrets/PII), and **Runtime Contract Serialization Tests** asserting serialized HTTP JSON responses match `contracts/openapi.yaml` 100%.
5. **Verification Commands:**
   - Resolve exact build, test, and migration commands from `services/api/AGENTS.md` (plus `harness/checks/run-all.mjs`).
