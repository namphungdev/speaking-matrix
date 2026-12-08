# Plan Review Contract (`np-plan`)

Every implementation plan authored by `np-plan` at `docs/plans/YYYYMMDD-HHMM-<feature>-<fe|be>.md` MUST conform to this contract before presentation at Gate 4a or Gate 5a.

## 1. Mandatory YAML Frontmatter State Machine

```yaml
---
feature: <###-feature-slug>
task_type: frontend        # Mandatory routing key: frontend | backend (NEVER fullstack)
sop_step: step-4           # Traceability metadata: step-4 (frontend) | step-5 (backend)
status: draft              # State machine: draft -> approved -> completed
revision: 1                # Increments on each Human feedback round (max 3)
effort_budget: medium      # small | medium | large
baseline_commit: "<git rev-parse HEAD>"
---
```

- `np-plan` creates plans with `status: draft` and promotes them to `status: approved` ONLY after explicit Human approval.
- `np-execute` refuses to run unless `status: approved`, and transitions the file to `status: completed` after Gate 4b/5b verification passes 100%.

## 2. Effort Budget Tiers (Discovery Discipline)

Declare the tier before exploring source code:
- **`small` (1–3 affected files):** Max 6 file reads, max 3 searches.
- **`medium` (4–10 affected files):** Max 12 file reads, max 6 searches.
- **`large` (new feature module or DB migration wave):** Explicitly justify why broader discovery is required before reading beyond `medium` limits.

Rule: Always search symbols/paths first before reading full files, and halt discovery immediately once Unit Contracts and anchor comparisons are solid.

## 3. Required Plan Sections

1. **Business Summary & Acceptance Gate:**
   - 2–4 sentences summarizing feature goal and strict boundary (FE mock-backed UI vs. BE+DB persistence/API).
   - Exact verification commands resolved dynamically from nested `AGENTS.md` plus `harness/checks.tsv`.
2. **Component Diagram (`plantuml`):**
   - One concise `plantuml` fenced text block illustrating components/layers and data flow.
   - Label every node clearly as `NEW`, `MODIFIED`, or `REUSED`.
   - Never generate HTML diagram viewers or interactive canvas artifacts.
3. **Unit Contracts & Atomic Tasks (`- [ ] FE-1..FE-n` or `- [ ] BE-1..BE-n`):**
   - Every task must be atomic, independently verifiable, and prefixed with a markdown checkbox (`- [ ]`) so `np-execute` can check off progress (`- [x]`).
   - Every unit (component/hook/API module for FE; entity/MediatR command/query/handler/controller for BE) MUST specify:
     - **Parameters / Props** (exact types from `contracts/openapi.yaml` or domain models)
     - **Returns / UI States** (exact return shape or Populated/Empty/Loading/Error/Validation coverage)
     - **Errors** (contract error codes, validation failures, auth denials)
     - **Side Effects** (network calls, cache invalidation, DB writes, structured logs)
     - **Duplication Check** (exact search query executed against the repo proving no existing utility/component/handler already provides this behavior)
     - **Performance / Concurrency Notes** (e.g., N+1 query avoidance, `AsNoTracking()`, transaction boundary, memoization/re-render control, idempotency)
4. **Affected Files & File Budget (Granularity Gate):**
   - Table listing every created or modified file with a 1-line justification for every **NEW** file.
   - **Anchor Comparison:** Compare total new files planned against one comparable existing module in the repo (e.g., `apps/web/src/features/auth` or `AuthController` + handlers). Justify any count exceeding the anchor.
   - **Not Changing:** Explicit list of adjacent files/modules intentionally left untouched to prevent scope creep.
5. **Architectural Decisions (Conditional):**
   - Include only when a real design fork exists. Present 2–3 options with pros, cons, reversibility (`High` / `Medium` / `Low`), and a `(Recommended)` choice.
6. **Revision History:**
   - Record each review round (`Rev 1`, `Rev 2`, `Rev 3`) and the exact changes applied from Human feedback.

## 4. Lesson Capture Criteria (`.work/<###-feature>/lessons-pending.md`)

- Record a lesson ONLY when the Human states a durable, cross-feature architectural or style rule during review (tag with `confidence: dev_confirmed`).
- Do NOT record task-specific nits (such as renaming a local variable or splitting one task).
