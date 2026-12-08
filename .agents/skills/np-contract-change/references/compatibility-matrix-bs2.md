# Contract Compatibility Matrix (`[BS-2]` Reference — `np-contract-change`)

Only the **Human** has final authority to classify Breaking vs. Non-breaking changes (`[BS-2]`). Use this matrix to prepare accurate proposals in Step 2:

## 1. Breaking Changes (Require `np-adr` + Explicit Human Approval)
- Removing an existing endpoint, HTTP method, or response field.
- Renaming any request or response property, path parameter, query parameter, or enum value.
- Changing a field's data type, format, or nullability from nullable to non-nullable on a request (or non-nullable to nullable on a response).
- Adding a new `required: true` request field or tightening validation constraints (e.g., shrinking `maxLength`).
- Removing a previously accepted enum value or changing error envelope structure/status semantics.

## 2. Non-Breaking Changes (Require Human Schema Approval + Regen; No ADR Needed)
- Adding a brand-new independent endpoint.
- Adding an optional (`required: false`) request property with safe backward-compatible server defaults.
- Adding a new nullable or additive response property that existing consumers can safely ignore.
- Relaxing an overly strict request validation rule or adding descriptive metadata (`summary`, `description`, `example`).
- Marking a legacy field `deprecated: true` while keeping it functional during a multi-client transition window.

## 3. Security & Privacy Rule
- Stripping a sensitive or internal field from an API response for security/AuthZ is **mandatory at the Backend boundary** and treated as a **Breaking** change requiring explicit Human approval and type regeneration.
