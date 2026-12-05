# Feature Specifications (`docs/specs/`)

All cross-stack feature specifications live here alongside their frozen JSON DTO Contract in `docs/contracts/<feature>.json`.

## Naming Convention
- **New feature:** `docs/specs/<feature>.md` (`kebab-case`, e.g., `docs/specs/flashcard-progress.md`) paired with `docs/contracts/<feature>.json`.
- **Existing feature upgrade:** Update the existing living spec and contract files directly; do not create duplicates.

## Standard Spec Template

### 1. Domain & SQL Server Schema
- Domain model (`Domain/Entities/`) vs persistence entity (`Infra/Entities/*Entity.cs`) separation.
- Tables, columns, FKs, indexes, `HasMaxLength` / `HasPrecision`, UTC timestamps, and migration required (`Yes/No`).

### 2. API Contract Reference (`docs/contracts/<feature>.json`)
- **Single Source of Truth:** Link to `docs/contracts/<feature>.json` using compact JSON DTO Contract format (`endpoints`, `method`, `path`, `auth`, `request`, `response`, `errors`).
- **Auth Context:** Fields extracted server-side from JWT claims / `RequestMeta` (`InjectMetaIfMissing<T>`), never trusted from client body.
- **Envelope:** `BaseResponse<T>` serialized as **`camelCase`** (`{ "code": 200, "data": ..., "error": null, "details": null }`), never `ProblemDetails`.

### 3. UI State Mapping & Client / Hardware State
- Map each `docs/prototypes/<feature>.html` region to exact fields in `docs/contracts/<feature>.json`.
- Explicitly define all 4 UI states: **Default / Loading / Empty / Error**.
- **Client / Hardware State (if applicable):** When using Microphone / Web Speech API / Audio, specify permission lifecycle (`prompt | granted | denied | unsupported`), hardware fallback UX, and required Vitest stubs for `jsdom`.
