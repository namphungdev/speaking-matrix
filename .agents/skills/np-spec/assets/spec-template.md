---
feature: <feature-slug>
version: "1.0"
last_updated: "YYYY-MM-DD"
status: active
# Optional (populated at Step 2 for UI features):
# stitch_project_id: "projects/<id>"
# stitch_screen_ids: ["<screen-id>"]
---

# Feature Specification: <Feature Title>

## 1. Overview & Scope
- **Feature Type:** Full-Stack UI | Backend-Only (Non-UI)
- **Objective:** Concise description of the user or system outcome.
- **In Scope:** Bullet list of capabilities delivered in this feature.
- **Out of Scope:** Explicit exclusions to prevent scope creep.
- **Delta Summary (Post-Deploy Updates Only):** Concise summary of what changed since the previous version (omit for v1.0).

## 2. User Flows & Acceptance Criteria

### Flow 1: <Primary Happy Path>
1. User performs `<action 1>`.
2. System validates `<condition>` and persists `<outcome>`.
3. User observes `<result>`.

**Acceptance Criteria:**
- **AC-1:** Given `<precondition>`, when `<user/system trigger>`, then `<observable verifiable outcome>`.
- **AC-2:** Given `<invalid input or unauthorized state>`, when `<trigger>`, then `<exact user-visible error handling and unchanged state>`.

## 3. System Impact Map
*(Conceptual impact only — do NOT paste raw JSON payloads or SQL column DDL here.)*

| Layer | Affected Area / Capability | Notes |
| :--- | :--- | :--- |
| **Frontend** | `<Screens, routes, reused components, or N/A>` | `<Navigation & responsive behavior>` |
| **API Capabilities** | `<Conceptual operations: e.g., list/create/update>` | `<Defined formally in contracts/openapi.yaml at Step 3>` |
| **Persistent Entities** | `<Conceptual domain entities & relationships>` | `<Defined formally in db-design.md at Step 3>` |
| **AuthN / AuthZ** | `<Required roles, ownership/anti-IDOR boundaries>` | `<Public vs. authenticated vs. owner-only>` |

## 4. Required UI States
*(Mark `N/A — Backend-Only` for non-UI features.)*
- **Populated Data:** Expected layout, ordering, pagination/filtering, and primary actions.
- **Empty State:** Copy, visual cue, and primary call-to-action when no records exist.
- **Loading State:** Layout-preserving skeleton or progress feedback.
- **Error State:** Recoverable banner/inline feedback and retry affordance.
- **Validation & Modals/Forms:** Client/server field validation rules, dirty-form handling, and confirmation dialogs.
- **Responsive & Hardware Rules:** Mobile/tablet/desktop breakpoints and browser/hardware permission states (if applicable).

## 5. Business Rules, Edge Cases & ADR Constraints
- **BR-1:** `<Invariant business rule>`
- **Edge Case 1:** `<Concurrency, boundary length, empty/null, duplicate submission, or timezone rule>`
- **ADR Constraints:** `<List relevant ADR IDs from docs/decisions/INDEX.md or "None">`

## 6. Core Verification Scenarios (Step 6 E2E Targets)
- **E2E-1 (Happy Path + Reload Persistence):** `<End-to-end flow proving persisted state survives full page reload>`
- **E2E-2 (Negative / Validation Path):** `<Invalid submission rejected cleanly>`
- **E2E-3 (Security / AuthZ Path):** `<Unauthenticated or cross-tenant access denied>`
