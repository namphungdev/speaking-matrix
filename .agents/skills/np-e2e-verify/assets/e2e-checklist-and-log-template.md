# Step 6 — Lightweight Integration Checklist & Audit Log Templates

## Part A: Phase 1 Lightweight Checklist Plan (Present for Quick Human Approval)
- **Feature:** `<###-feature>` (`Full-Stack UI` | `Backend-Only`)
- **Mock-to-Real Switch Points:** `<Exact FE API toggle/env files or N/A>`
- **Isolated Test DB Seed & E2E Scenarios:**
  1. Happy Path + full reload persistence (`<scenario from spec.md>`)
  2. Negative validation path (`<invalid payload -> expected 400 envelope>`)
  3. Security / AuthZ path (`<unauthenticated/unauthorized -> expected 401/403>`)
- **Deterministic Checks:** Full `harness/checks.tsv` suite + diff security audit
- **Living Doc & Log Targets:**
  - `docs/specs/<###-feature>/spec.md` (confirm synced)
  - `docs/log/YYYYMMDD-<feature>-<slug>.md` (new 10–15 line entry)
  - `docs/plans/YYYYMMDD-HHMM-<feature>.md` (stamp commit hash + rollback tag)
  - Clean `.work/<###-feature>/` after evidence capture

---

## Part B: Audit Log Entry Template (`docs/log/YYYYMMDD-<feature>-<slug>.md`)
Keep entries concise (`10–15` lines):

```markdown
# Change Log: <Feature Title> (<Slug>)

- **Date:** YYYY-MM-DD
- **Feature:** `<###-feature>`
- **Scope:** `<FE / BE / DB / Contract / Docs>`
- **Requester / Reason:** `<Product milestone / customer request / defect ID>`
- **Delta Summary:**
  - `<Concise bullet 1 of delivered behavior or schema change>`
  - `<Concise bullet 2 of contract or UI change>`
- **Verification:** E2E happy + reload persistence + negative/AuthZ passed; `harness/checks.tsv` exit `0`.
- **Commit / PR / Checkpoint:** `<Feature Commit Hash> | PR #<TBD> | Tag: checkpoint/<feature>-vX.Y`
```
