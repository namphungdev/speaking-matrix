## Step 5 — Backend & Database Implementation Plan (<Feature Title>)

- **Canonical API Contract:** `contracts/openapi.yaml`
- **Frozen DB Design Source:** `.work/<###-feature>/db-design.md`
- **Architecture & ADR References:** `docs/architecture.md`, `docs/decisions/INDEX.md`
- **Planned:** `YYYY-MM-DD HH:MM`

### 1. Frozen Schema Summary (Persisted From `.work/<###-feature>/db-design.md`)
- **Tables / Columns Added or Modified:** `<Concise permanent summary of schema changes>`
- **Indexes / Constraints / Backfill:** `<Key indexes, FKs, and existing-row defaults>`
- **Two-Step Migration Required?:** `No` | `Yes — Wave 1 Nullable Only (Wave 2 Drop Deferred)`

### 2. Step 5 Task Breakdown (Approve Before Coding)
| Task ID | Layer / Target File(s) | Responsibility | Verification |
| :--- | :--- | :--- | :--- |
| BE-1 | `<Infra entities & migration>` | Persistence config, migration script, isolated Testing DB seed | Migration applies on Testing DB |
| BE-2 | `<Domain & Application>` | Decoupled entities, CQRS handlers, validators, domain rules | Unit tests + `arch-boundaries` |
| BE-3 | `<API Boundary & Mappers>` | Thin controller, AuthN/AuthZ/anti-IDOR checks, explicit DTO mapping, structured logs | Integration tests |
| BE-4 | `<Serialization & Test Suite>` | Unit, isolated-DB integration, and runtime OpenAPI serialization tests | Full test suite `exit 0` |

### 3. Security, Observability & Verification Checklist
- **AuthN / AuthZ & Anti-IDOR:** `<Explicit role & owner checks per endpoint>`
- **Structured Logging Events:** `<Key success/failure events logged without PII/secrets>`
- **Verification Commands (From Nested BE `AGENTS.md` & `harness/checks.tsv`):**
  - Clean Architecture & package pinning check (`exit 0`)
  - Backend build (`exit 0`, zero `[BS-1]` suppressions)
  - Unit + isolated Testing DB integration + runtime contract serialization tests (`exit 0`)
