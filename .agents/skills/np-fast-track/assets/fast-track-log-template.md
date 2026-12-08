# Fast-Track Change Log Entry (`docs/log/YYYYMMDD-<feature>-<slug>.md`)

Keep entries concise (`10–15` lines):

```markdown
# Fast-Track Log: <Short Title> (<Slug>)

- **Date:** YYYY-MM-DD
- **Scope:** `<FE | BE | Case 1 Pure UI | Internal Refactor>`
- **Authority:** Human `[BS-2]` Fast-Track Exemption Granted
- **Boundary Impact:** Zero API contract (`contracts/openapi.yaml`) and zero DB schema changes.
- **Delta Summary:**
  - `<Root cause and scoped fix or Case 1 UI tweak>`
  - `<Regression test added at path/to/test>`
- **Verification:** Scoped build/lint/tests + `harness/checks.tsv` exited `0` (zero `[BS-1]` disables).
- **Commit / PR:** `<Commit Hash> | PR #<TBD>`
```
