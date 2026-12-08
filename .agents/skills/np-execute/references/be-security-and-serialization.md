# Backend Security, Clean Architecture & Runtime Serialization Checklist (Step 5 — `np-execute` / `backend`)

Verify every control below before presenting Gate 5b:

## 1. Clean Architecture & Boundary Decoupling
- Dependency direction strictly obeys `arch-boundaries` in `harness/checks.tsv`.
- Domain entities and Application models remain decoupled from wire-level API DTOs; explicit mapping occurs at the API Boundary layer.
- Internal database entity fields (password hashes, internal audit tokens, foreign-key internals not in `contracts/openapi.yaml`) are NEVER leaked in HTTP responses.
- Code-first Swagger/OpenAPI middleware remains read-only and never overwrites `contracts/openapi.yaml`.

## 2. Database & Migration Safety
- Migrations execute via proper migration runners (`MigrateAsync` or equivalent) — never `EnsureCreated()`.
- All automated migration tests run exclusively against the isolated local `Testing` DB configured in nested BE `AGENTS.md` and `.env.test`.
- Destructive removals follow Two-Step Migration (Wave 1 nullable + validation removal; Wave 2 post-soak drop).
- Read-only queries use non-tracking reads where supported, bounded column lengths, UTC timestamps, and parameterized queries (zero string-interpolated SQL).

## 3. Feature Security & Observability
- Every new endpoint enforces explicit authentication and authorization attributes/policies matching `contracts/openapi.yaml`.
- Resource-scoped operations verify caller ownership (preventing IDOR / horizontal privilege escalation) using authenticated server-side claims rather than client-supplied user IDs.
- Boundary validators reject malformed inputs with exact contract error envelope shapes and status codes.
- Structured logs capture business transitions, authorization denials, and unexpected failures with correlation IDs while scrubbing all secrets, tokens, passwords, and PII.

## 4. Runtime Contract Serialization Verification (`docs/sop.md` §5.4)
- Automated HTTP tests serialize actual controller/handler responses to JSON and assert 100% conformance with `contracts/openapi.yaml`:
  - Exact property names and casing (`camelCase` or contract-specified casing).
  - Required fields present; nullable vs. non-nullable types accurate.
  - Enum values, date/UUID formats, and error envelopes match contract schemas.
  - Negative cases (400 validation, 401 unauthenticated, 403 forbidden, 404 not found) return contract-compliant error shapes.
