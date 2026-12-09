# Frontend Mock, Boundary & State Checklist (Step 4 — `np-execute` / `frontend`)

Verify every item during Step 4 execution and before presenting Gate 4b:

## 1. Visual Contract Fidelity (No Slop)
- Every screen region, interactive control, and copy element aligns with the approved Stitch screens and `docs/specs/_shared/DESIGN.md`.
- Zero raw copy-pasted Stitch HTML markup or inline style blobs leaked into production components.
- Uses `docs/specs/_shared/DESIGN.md` tokens and reusable UI primitives defined in nested FE `AGENTS.md`.

## 2. Contract & Mock Hygiene
- All API request/response types are imported exclusively from the Step 3 generated types module (zero duplicate hand-written DTO interfaces).
- Mock handlers/fixtures validate cleanly against `contracts/openapi.yaml` field names, nullability, and enums.
- Mock-to-real switching is cleanly isolated behind the repository's API client / environment toggle so Step 6 (`np-e2e-verify`) requires minimal, predictable wiring.

## 3. Complete State & Error Coverage
- **Populated Data:** Pagination, sorting, empty-safe optional field rendering, and optimistic/refetch updates behave cleanly.
- **Empty State:** Renders helpful guidance and primary CTA without broken tables or raw placeholders.
- **Loading State:** Renders layout-preserving skeletons; disables duplicate submit clicks while mutating.
- **Error State:** Maps contract error envelope codes/messages to user-friendly feedback with retry affordance; never exposes raw stack traces.
- **Validation & Accessibility:** Form validation matches contract constraints; keyboard focus, labels, and ARIA attributes are intact.

## 4. Architecture & Test Integrity
- Module imports obey all unidirectional boundary rules in nested FE `AGENTS.md`.
- Hardware/browser APIs (microphone, speech, audio, storage) are isolated outside API data-fetching modules.
- Component tests cover happy path, empty state, loading state, validation failure, and server error handling without weakening existing tests or adding `[BS-1]` inline disables.
