# Post-Deploy Delta Mode Rules (Step 1 — `np-spec`)

Use this reference when modifying an already-deployed feature under `docs/specs/###-feature/`.

## 1. Fixed Feature Folder Rule
- Every feature owns exactly **one permanent directory** (`docs/specs/###-feature/`).
- NEVER create duplicate versioned files (`spec-v2.md`, `spec-2026.md`) or allocate a new `###` feature number for an enhancement or field removal on an existing feature.
- Always edit `docs/specs/###-feature/spec.md` **in place**.

## 2. Semantic Frontmatter Version Bumping
- **Case 2 (Breaking / Field Removal impacting BE & DB):** Increment the major or minor version clearly (for example, `"1.0"` -> `"2.0"` for breaking contract/data removals) and update `last_updated: "YYYY-MM-DD"`.
- **Case 3 (Additive Change impacting FE, BE & DB):** Increment the minor version (for example, `"1.0"` -> `"1.1"`) and update `last_updated: "YYYY-MM-DD"`.
- Keep `status: active` unless a feature is formally deprecated/retired by Human approval.

## 3. Classification & Downstream Routing
| Delta Case | Description | Required Step 1 Focus | Downstream Track Routing |
| :--- | :--- | :--- | :--- |
| **Case 1: Pure UI** | No BE/DB/AuthZ privacy impact (e.g., hiding a non-sensitive UI label) | Do NOT run `np-spec`; requires explicit Human `[BS-2]` Fast-Track exemption | Route to `np-fast-track` |
| **Case 2: Breaking / Removal** | Removing fields, changing validation/types, or hiding fields for privacy/AuthZ | Update affected flows, ACs, and Impact Map; note Two-Step Migration requirement (Wave 1 nullable -> Wave 2 post-soak drop) | Quick Delta Step 2 -> Strict Steps 3–6 (`np-contract-freeze` + `np-adr` if Breaking) |
| **Case 3: Additive** | Adding new fields, capabilities, or entities | Add new ACs, UI states, and backfill/default expectations for existing records | Full Steps 2–6 in Delta Mode |

## 4. Security Privacy Exception
- If a Human asks to "hide a field on the UI" for **privacy, security, or role-based access control**, it is **NOT** a Case 1 Pure UI change. It MUST strip the field at the Backend API boundary and therefore enters **Case 2** via `np-spec` -> Steps 3–6.
