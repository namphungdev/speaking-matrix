---
feature: <###-feature-slug>
task_type: backend
sop_step: step-5
status: draft
revision: 1
effort_budget: medium
baseline_commit: "<git rev-parse HEAD>"
---

# Implementation Plan: <Feature Title> (Step 5 — Backend & Database)

- **Feature Spec:** `docs/specs/<###-feature>/spec.md`
- **Canonical API Contract:** `contracts/openapi.yaml`
- **Frozen DB Design Source:** `.work/<###-feature>/db-design.md`
- **Architecture & ADR References:** `docs/architecture.md`, `docs/decisions/INDEX.md`
- **Created:** `YYYY-MM-DD HH:MM`
- **Rollback Checkpoint (Stamped at Step 6):** `TBD (Git Commit Hash / Tag: checkpoint/<feature>-vX.Y)`

## 1. Business Summary & Acceptance Gate

- **Summary:** `<2-4 sentences describing backend persistence, CQRS handlers, AuthZ, and runtime contract serialization scope>`
- **Frozen DB Schema Summary (Persisted From `.work/<###-feature>/db-design.md`):**
  - **Tables / Columns Added or Modified:** `<Permanent summary of schema changes>`
  - **Indexes / Constraints / Backfill:** `<Key indexes, FKs, unique constraints, and existing-row defaults>`
  - **Two-Step Migration Required?:** `No` | `Yes — Wave 1 Nullable Only (Wave 2 Drop Deferred)`
- **Acceptance Gate Commands (resolved from `services/api/AGENTS.md` & `harness/checks.tsv`):**
  - Backend build & unit/integration/serialization tests on isolated SQLite `.env.test` (`exit 0`)
  - `node harness/checks/run-all.mjs --phase pre-commit` (`exit 0`, including `arch-boundaries` and zero `[BS-1]` suppressions)

## 2. Component Diagram (PlantUML)

```plantuml
@startuml
package "services/api/SpeakingMatrix" {
  component "<Controller> [MODIFIED]" as Api
  component "<Command/Query Handler + Validator> [NEW]" as App
  component "<Domain Entity / Interface> [NEW]" as Domain
  component "<Repository + EF Migration> [NEW]" as Infra
  database "Isolated SQLite Testing DB [REUSED]" as Db
}
Api --> App
App --> Domain
Infra --> Domain
Infra --> Db
@enduml
```

## 3. Unit Contracts & Atomic Tasks (Approve Before Coding)

### - [ ] BE-1: `<Persistence Entities, Configurations & Isolated Testing DB Migration>`
- **Target File(s):** `<src/SpeakingMatrix.Infra/Entities/..., Migrations/...>`
- **Parameters / Props:** `<Entity properties, column lengths/precisions, constraints>`
- **Returns / UI States:** `<Persisted schema & deterministic Testing DB seed data>`
- **Errors:** `<Unique/FK constraint handling>`
- **Side Effects:** `<Schema migration applied ONLY via MigrateAsync() on isolated Testing DB>`
- **Duplication Check:** `<Exact search query confirming no existing entity/table duplicates this>`
- **Performance / Concurrency Notes:** `<Query indexes, AsNoTracking() reads, optimistic concurrency if needed>`
- **Verification:** `<Migration applies cleanly on isolated SQLite Testing DB>`

### - [ ] BE-2: `<Domain Models, CQRS Handlers & FluentValidation Rules>`
- **Target File(s):** `<src/SpeakingMatrix.Domain/..., src/SpeakingMatrix.Application/...>`
- **Parameters / Props:** `<Command/Query records decoupled from wire DTOs>`
- **Returns / UI States:** `<Domain Result / Application DTO>`
- **Errors:** `<DomainException / InvalidUserInputException mapped to contract error codes>`
- **Side Effects:** `<Repository writes, transaction scope>`
- **Duplication Check:** `<Exact search query confirming no existing handler/service duplicates this>`
- **Performance / Concurrency Notes:** `<N+1 avoidance, single transaction boundary, cancellation tokens>`
- **Verification:** `<Unit tests + arch-boundaries exit 0>`

### - [ ] BE-3: `<API Boundary Controller, Mappers, AuthZ/Anti-IDOR & Structured Logs>`
- **Target File(s):** `<src/SpeakingMatrix.Api/Controllers/..., Mapping/...>`
- **Parameters / Props:** `<Contract-aligned request payloads & authenticated claims>`
- **Returns / UI States:** `<BaseResponse<T> matching contracts/openapi.yaml>`
- **Errors:** `<400/401/403/404/409 contract error envelopes>`
- **Side Effects:** `<Structured logs on business transitions & auth denials; zero PII/secrets>`
- **Duplication Check:** `<Exact search query confirming controller/base-class reuse>`
- **Performance / Concurrency Notes:** `<Rate limiting, payload bounds, non-blocking async I/O>`
- **Verification:** `<Integration tests on isolated Testing DB>`

### - [ ] BE-4: `<Runtime Contract Serialization Tests & Full Verification>`
- **Target File(s):** `<tests/SpeakingMatrix.Application.Tests/...>`
- **Parameters / Props:** `<HTTP test client requests covering happy + negative paths>`
- **Returns / UI States:** `<Actual serialized JSON asserted 100% against contracts/openapi.yaml>`
- **Errors:** `<Verified 400/401/403/404 error envelope conformance>`
- **Side Effects:** `<Isolated Testing DB setup/teardown>`
- **Duplication Check:** `<Exact search query confirming test fixture/factory reuse>`
- **Performance / Concurrency Notes:** `<Fast deterministic isolated test execution>`
- **Verification:** `<Full BE build, test suite, and harness checks = exit 0>`

## 4. Affected Files & File Budget (Granularity Gate)

- **Anchor Module Comparison:** `<Planned N new files vs. anchor module (e.g., Auth feature across layers: M files) — justification>`

| Action | File Path | Justification |
| :--- | :--- | :--- |
| NEW | `<path>` | `<1-line reason>` |
| MODIFIED | `<path>` | `<1-line reason>` |

- **Not Changing:** `<Explicit list of adjacent layers/controllers/contracts intentionally left untouched>`

## 5. Security, Observability & Serialization Checklist

- **AuthN / AuthZ & Anti-IDOR:** `<Explicit role & server-side resource ownership checks per endpoint>`
- **Structured Logging Events:** `<Key success/failure events logged without secrets or PII>`
- **Runtime Serialization Coverage:** `<Endpoints and status codes verified against contracts/openapi.yaml>`

## 6. Architectural Decisions (Optional — Include Only If Applicable)

- **Decision:** `<Topic>` — Option A `(Recommended)` vs. Option B (pros, cons, reversibility).

## 7. Revision History

| Revision | Date | Summary of Human Feedback & Changes |
| :--- | :--- | :--- |
| 1 | `YYYY-MM-DD` | Initial draft created by `np-plan`. |
