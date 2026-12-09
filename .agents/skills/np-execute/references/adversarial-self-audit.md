# Adversarial Self-Audit Checklist (`np-execute`, Step 5)

Execute this read-only diff review **ONLY AFTER** Step 4 (Independent Verification & Granularity Gate) passes 100% (`exit 0`).

## 1. Audit Scope & Rules
- Inspect `git diff <baseline_commit>` plus newly added files, excluding any `preexisting_dirty` files recorded in Step 1.
- Report **only** `Critical` and `High` findings — skip stylistic nits already covered by linters.
- Findings are **informational for the Human Gate**: do **NOT** autonomously revert passing green code. Present exact file/line references and recommended remediation so the Human decides at Gate 4b or Gate 5b.
- If a finding reveals a durable cross-feature rule, append a concise note to `.work/<###-feature>/lessons-pending.md`.

## 2. Backend Adversarial Checks (`task_type: backend`)
- **Entity / PII Leakage (`Critical`):** Are EF Core entities returned directly from controllers, or are internal fields (password hashes, secrets, tokens, raw DB internals) exposed outside `contracts/openapi.yaml`?
- **AuthZ & Anti-IDOR (`Critical`):** Does every new or modified endpoint enforce `[Authorize]` / role policies and verify caller ownership from server-side JWT claims rather than trusting client-supplied IDs?
- **SQLi / Injection & Unsafe Logging (`Critical`):** Are any queries string-interpolated instead of parameterized? Are secrets, tokens, or PII written to Serilog?
- **Transaction & Query Traps (`High`):** Are multi-write mutations missing transaction boundaries, or are read loops triggering N+1 database queries?
- **Contract Drift (`High`):** Do actual serialized JSON field names, nullability, enum values, or error envelopes diverge from `contracts/openapi.yaml`?

## 3. Frontend Adversarial Checks (`task_type: frontend`)
- **Contract & Type Violations (`Critical`):** Are there any hand-written duplicate API DTOs, `any` casts hiding schema gaps, or hardcoded response shapes outside `contracts/openapi.yaml`?
- **XSS & Unsafe DOM (`Critical`):** Is untrusted server/user content injected via `dangerouslySetInnerHTML` or unsanitized URLs?
- **Missing Required UI States (`High`):** Are Empty, Loading skeleton, Error + Retry, or Form Validation states silently omitted or stubbed with placeholders?
- **Design Export Slop & Boundary Leaks (`High`):** Did raw Stitch HTML/inline style exports leak into production components, or did a feature violate `shared -> features -> app` import rules?
- **Dead Code & Unplanned Files (`High`):** Are there unused helpers, commented-out blocks, or files outside the approved plan's `File Budget` without justification?

## 4. Report Format (Embedded in `[BS-4]` Gate Handoff)
- **Self-Audit Verdict:** `0 Critical, 0 High` (or exact counts).
- For each finding: `[Severity] <file>:<line> — <concise risk description> — <suggested Human action>`.
