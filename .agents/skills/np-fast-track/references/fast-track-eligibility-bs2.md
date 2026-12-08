# Fast-Track Eligibility & Escalation Rules (`[BS-2]` Reference — `np-fast-track`)

## 1. Mandatory `[BS-2]` Authority Invariant
- **ONLY THE HUMAN** may authorize Fast-Track execution.
- If a user asks to "fix a bug" without explicitly granting Fast-Track, confirm whether they authorize `[BS-2]` Fast-Track (when zero API/DB impact exists) before proceeding.

## 2. Eligible Scenarios (When Explicitly Approved by Human)
- Isolated bug-fix inside existing FE or BE logic with **zero** changes to `contracts/openapi.yaml`, database schemas/migrations, or AuthZ policies.
- Post-Deploy **Case 1 Pure UI Change** (CSS, spacing, typography, copy, or hiding a non-sensitive display field already allowed by AuthZ).
- Internal refactoring that preserves all external contracts, routes, and database structures.

## 3. Automatic Disqualification -> Escalate to Full Contract-First Track
Halt `np-fast-track` immediately if diagnosis reveals ANY of the following:
- Any new or modified FE–BE API endpoint, payload field, status code, or error shape.
- Any database table, column, constraint, index, or migration change.
- Any third-party API or webhook integration change.
- Hiding or filtering data for **privacy, security, or role-based access control** (must be enforced at the Backend API boundary -> Case 2 Delta Mode).
- Conflict with any `status: accepted` ADR in `docs/decisions/INDEX.md` (requires `np-adr`).
