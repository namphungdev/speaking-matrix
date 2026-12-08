# Contract Change Proposal (`.work/<###-feature>/contract-change-proposal.md`)

- **Feature:** `<###-feature>`
- **Paused Station:** `Step 4 (FE)` | `Step 5 (BE)`
- **Date:** `YYYY-MM-DD`
- **Proposed Classification (`[BS-2]` — Human Confirms):** `Non-breaking` | `Breaking (ADR Required)`

## 1. Consumer / Domain Need
Describe the exact mismatch discovered during implementation and why it cannot be satisfied cleanly by the current frozen `contracts/openapi.yaml`.

## 2. Exact Proposed Diff (`contracts/openapi.yaml`)
```yaml
# Show only the targeted path/schema/parameter diff
```

## 3. Downstream Impact Assessment
- **Generated Types / Mocks Affected:** `<List generated output paths to regenerate>`
- **Frontend Impact:** `<Screens/hooks/tests requiring resync>`
- **Backend & DB Impact:** `<Handlers/mappers/serialization tests; state if db-design.md also changes>`
- **ADR Conflict Check:** `None` | `Conflicts with ADR NNNN (requires np-adr before applying)`

## 4. Human Approval Decision (`[BS-2]`)
- [ ] Approved as **Non-breaking** (proceed directly to Steps 4–7)
- [ ] Approved as **Breaking** (draft & accept ADR via `np-adr` first, then execute Steps 4–7)
- [ ] Rejected (keep frozen contract unchanged; follow Human guidance)
