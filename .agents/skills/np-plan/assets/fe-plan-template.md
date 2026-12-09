---
feature: <###-feature-slug>
task_type: frontend
sop_step: step-4
status: draft
revision: 1
effort_budget: medium
baseline_commit: "<git rev-parse HEAD>"
---

# Implementation Plan: <Feature Title> (Step 4 — Frontend)

- **Feature Spec:** `docs/specs/<###-feature>/spec.md`
- **Visual Contract:** Approved Stitch Screens (`stitch_project_id` / `stitch_screen_ids` in `spec.md`) + `docs/specs/_shared/DESIGN.md`
- **Canonical API Contract:** `contracts/openapi.yaml`
- **Created:** `YYYY-MM-DD HH:MM`
- **Rollback Checkpoint (Stamped at Step 6):** `TBD (Git Commit Hash / Tag: checkpoint/<feature>-vX.Y)`

## 1. Business Summary & Acceptance Gate

- **Summary:** `<2-4 sentences describing user-facing scope and mock-backed Step 4 boundary>`
- **Shared Tokens & Primitives Reused:** `<Existing UI primitives, hooks, layouts, and styling tokens>`
- **Generated Contract Types & Mocks Imported:** `<Exact generated type & MSW mock module paths from apps/web/AGENTS.md>`
- **ESLint Feature-Zone Registration:** `<Required import/no-restricted-paths entry in apps/web/.eslintrc.cjs or N/A>`
- **Acceptance Gate Commands (resolved from `apps/web/AGENTS.md` & `harness/checks.tsv`):**
  - Typecheck, lint, unit/component tests, production build (`exit 0`)
  - `node harness/checks/run-all.mjs --phase pre-commit` (`exit 0`, zero `[BS-1]` suppressions)

## 2. Component Diagram (PlantUML)

```plantuml
@startuml
package "apps/web/src" {
  component "<PageRoute> [MODIFIED]" as Route
  component "<FeatureComponent> [NEW]" as FeatureUI
  component "<ApiHook> [NEW]" as Hook
  component "<SharedPrimitive> [REUSED]" as SharedUI
  component "openapi.generated.ts [REUSED]" as Types
}
Route --> FeatureUI
FeatureUI --> SharedUI
FeatureUI --> Hook
Hook --> Types
@enduml
```

## 3. Unit Contracts & Atomic Tasks (Approve Before Coding)

### - [ ] FE-1: `<API Hooks & Contract-Validated Mock Handlers>`
- **Target File(s):** `<apps/web/src/features/<feature>/api/...>`
- **Parameters / Props:** `<Exact generated request types>`
- **Returns / UI States:** `<TanStack Query hook states & typed response shapes>`
- **Errors:** `<Contract error envelope mapping>`
- **Side Effects:** `<API calls, query cache invalidation>`
- **Duplication Check:** `<Exact search query run in repo confirming no existing hook/client duplicates this>`
- **Performance / Concurrency Notes:** `<Stale time, duplicate mutation guard, abort/cancellation>`
- **Verification:** `<Typecheck + mock handler unit test>`

### - [ ] FE-2: `<Production UI Components Matching Approved Stitch Screens & DESIGN.md>`
- **Target File(s):** `<apps/web/src/features/<feature>/components/...>`
- **Parameters / Props:** `<Component prop interfaces>`
- **Returns / UI States:** `<Populated, Empty, Loading skeleton, Error banner + retry, Validation>`
- **Errors:** `<Field validation & server error display>`
- **Side Effects:** `<Form submission, focus management>`
- **Duplication Check:** `<Exact search query confirming reuse of shared primitives>`
- **Performance / Concurrency Notes:** `<Render isolation, derived state, double-submit prevention>`
- **Verification:** `<Component tests covering all 5 UI states>`

### - [ ] FE-3: `<Route Integration, ESLint Boundary & Full Test Suite>`
- **Target File(s):** `<apps/web/src/app/routes/..., apps/web/.eslintrc.cjs, test files>`
- **Parameters / Props:** `<Route params / loaders>`
- **Returns / UI States:** `<Integrated route view>`
- **Errors:** `<Route error boundary / auth redirect>`
- **Side Effects:** `<Navigation / route registration>`
- **Duplication Check:** `<Exact search query confirming route/nav conventions>`
- **Performance / Concurrency Notes:** `<Lazy route chunking if applicable>`
- **Verification:** `<Full FE typecheck, lint, test, build = exit 0>`

## 4. Affected Files & File Budget (Granularity Gate)

- **Anchor Module Comparison:** `<Planned N new files vs. anchor module (e.g., apps/web/src/features/<anchor>: M files) — justification>`

| Action | File Path | Justification |
| :--- | :--- | :--- |
| NEW | `<path>` | `<1-line reason>` |
| MODIFIED | `<path>` | `<1-line reason>` |

- **Not Changing:** `<Explicit list of adjacent files/modules intentionally left untouched>`

## 5. UI States & Contract Error Mapping

- **Populated / Empty / Loading:** `<Component & skeleton mapping>`
- **Error & Validation Mapping:** `<Contract error envelope fields -> UI banners & inline field messages>`

## 6. Architectural Decisions (Optional — Include Only If Applicable)

- **Decision:** `<Topic>` — Option A `(Recommended)` vs. Option B (pros, cons, reversibility).

## 7. Revision History

| Revision | Date | Summary of Human Feedback & Changes |
| :--- | :--- | :--- |
| 1 | `YYYY-MM-DD` | Initial draft created by `np-plan`. |
