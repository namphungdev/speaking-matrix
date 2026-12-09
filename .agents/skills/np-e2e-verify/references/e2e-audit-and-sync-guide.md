# Step 6 E2E Verification, Security Diff Audit & Sync Guide (`np-e2e-verify`)

## 1. Anti-Premature-Victory E2E Rules
- **Persistence Proof Required:** Never stop after an optimistic UI update or mock response. Reload the page (UI) or perform an independent read query (BE-only) to prove data was committed to the isolated Testing DB and re-hydrated cleanly.
- **Visual Parity Check (UI Features):** Compare rendered live browser screenshots/traces against the approved Stitch screens (`stitch_project_id` / `stitch_screen_ids` via Stitch MCP) and `docs/specs/_shared/DESIGN.md` across populated, empty, loading, and error states; flag any unintended layout drift.
- **Negative Path Proof:** Execute at least one invalid-input request (verifying contract error envelope rendering) and one unauthenticated/unauthorized request (verifying 401/403 denial without leaking data).

## 2. Quick Security Diff Audit Checklist
Inspect `git diff` across the feature branch before Gate 6b:
- [ ] **AuthN / AuthZ Coverage:** Every new mutating and private read endpoint requires authentication and verifies caller ownership (anti-IDOR).
- [ ] **Injection Safety:** Zero raw string-interpolated SQL; zero unsanitized HTML injection (`dangerouslySetInnerHTML` / `innerHTML`) on user-supplied data.
- [ ] **Response Hygiene:** Zero internal persistence fields (password hashes, internal secrets, uncontracted columns) serialized into HTTP responses.
- [ ] **Secrets & Config Hygiene:** Zero real `.env` files, API keys, JWT secrets, or production connection strings in diff; only `.env.test` / `.env.example` touched if needed.
- [ ] **Contract & Boundary Integrity:** Zero reverse Swagger overwrite of `contracts/openapi.yaml`; zero `[BS-1]` inline lint disables; zero weakened tests.

## 3. Living Documentation & Rollback Checkpoint Sync
- Confirm `docs/specs/###-feature/spec.md` frontmatter `version` and `last_updated` match final behavior.
- Confirm `docs/decisions/INDEX.md` includes any newly accepted ADR.
- Stamp the feature branch commit hash and planned rollback tag (`checkpoint/<feature>-vX.Y`) into `docs/plans/YYYYMMDD-HHMM-<feature>.md`.
- Provide the Human with the exact post-merge tagging command (`git tag -a checkpoint/<feature>-vX.Y -m "Checkpoint <feature> vX.Y"` after manual merge into trunk).
- Clean up transient drafts inside `.work/<###-feature>/` once all `[BS-4]` evidence is recorded in the Gate 6b handoff report.
