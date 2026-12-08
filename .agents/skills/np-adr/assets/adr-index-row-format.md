# ADR Index Row Format (`docs/decisions/INDEX.md`)

Every ADR file `docs/decisions/NNNN-<slug>.md` MUST have exactly one 1-line summary row in `docs/decisions/INDEX.md` so `SessionStart` ingests full architectural governance within minimal context budget:

```markdown
| NNNN | draft | YYYY-MM-DD | Concise 1-line architectural decision summary (<= 120 chars) | [NNNN-slug.md](NNNN-slug.md) |
```

## Status Transitions (Human-Controlled)
- `draft` -> Proposed by agent via `np-adr`; editable until Human acceptance.
- `accepted` -> Approved by Human; **immutable** (protected by Layer 2 `PreToolUse` `exit code 2` and Layer 3 `secrets-and-paths`).
- `superseded` -> Marked by Human in `INDEX.md` when a newer `accepted` ADR replaces it (the original accepted file remains untouched history).
