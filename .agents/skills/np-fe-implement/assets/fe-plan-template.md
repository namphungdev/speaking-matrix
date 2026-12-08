# Implementation Plan: <Feature Title> (Step 4 — Frontend)

- **Feature Spec:** `docs/specs/<###-feature>/spec.md`
- **Visual Contract:** `docs/specs/<###-feature>/prototype.html`
- **Canonical API Contract:** `contracts/openapi.yaml`
- **Created:** `YYYY-MM-DD HH:MM`
- **Rollback Checkpoint (Stamped at Step 6):** `TBD (Git Commit Hash / Tag: checkpoint/<feature>-vX.Y)`

## 1. Scope & Reused Modules
- **Shared Components / Tokens Reused:** `<List existing UI primitives, hooks, layouts, and styling tokens>`
- **Generated Contract Types & Mocks Imported:** `<Exact generated type & mock module paths from nested FE AGENTS.md>`
- **Module Boundary / Linter Registration:** `<Any required feature-zone rule update in FE linter config>`

## 2. Step 4 Task Breakdown (Approve Before Coding)
| Task ID | Target File(s) | Responsibility | Verification |
| :--- | :--- | :--- | :--- |
| FE-1 | `<api/hook files>` | Wire contract-typed API hooks & mock handlers | Typecheck + mock test |
| FE-2 | `<component files>` | Build production UI matching `prototype.html` across all states | Component tests |
| FE-3 | `<route/page files>` | Integrate feature into app shell & navigation | Build + lint |
| FE-4 | `<test files>` | Unit/component tests covering happy, empty, loading, error, validation | Test runner exit 0 |

## 3. UI States & Contract Error Mapping
- **Populated / Empty / Loading:** `<Component & skeleton plan>`
- **Error & Validation Mapping:** `<Contract error envelope fields -> UI banners & inline field messages>`

## 4. Verification Commands (From Nested FE `AGENTS.md` & `harness/checks.tsv`)
- Static typecheck (`exit 0`)
- Linter & architectural boundary check (`exit 0`, zero `[BS-1]` suppressions)
- Unit/component test suite (`exit 0`)
- Production bundle build (`exit 0`)
