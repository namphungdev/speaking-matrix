# Feature Specifications (`docs/specs/`)

All cross-stack feature contracts live here before implementation begins.

## Naming Convention
- **New feature:** `docs/specs/<NNN>-<feature-slug>.md` (zero-padded 3-digit sequence, e.g. `001-flashcard-progress.md`).
- **Existing feature upgrade:** Update the existing living spec file directly; do not create duplicates.

## Standard 3-Section Spec Template

### 1. Domain & SQL Server Schema
- Domain model (`Domain/Entities/`) vs persistence entity (`Infra/Entities/*Entity.cs`) separation.
- Tables, columns, FKs, indexes, `HasMaxLength` / `HasPrecision`, UTC timestamps, and migration required (`Yes/No`).

### 2. API Contract (`camelCase` JSON)
- **Endpoint & Auth:** `METHOD /api/...` — `[Authorize]` or `[AllowAnonymous]`.
- **Auth Context:** Fields extracted server-side from JWT claims / `RequestMeta` (`InjectMetaIfMissing<T>`), never trusted from client body.
- **Request JSON:** `BaseRequest<T>` (`{ "payload": { ... }, "meta": { ... } }`) or query/route params.
- **Response JSON (`BaseResponse<T>`):** Serialized as **`camelCase`** (`{ "code": 200, "data": ..., "error": null, "details": null }`).
- **Validation & Error Codes:** FluentValidation rules + `DomainException` HTTP status table (`400`, `401`, `404`, `409`, `500`).

### 3. UI State Mapping
- Map each Figma / `apps/web/specs/prototype.html` region to exact JSON response fields.
- Explicitly define all 4 UI states: `loading`, `empty`, `error`, `success`.
