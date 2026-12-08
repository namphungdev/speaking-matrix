# Doc-Gardening & Drift Remediation Checklist (`np-doc-garden`)

Use this checklist alongside `harness/checks.tsv` to audit and remediate repository drift:

## 1. Context Budget & Navigation Hygiene
- Root `AGENTS.md` remains a concise navigation map (`<= 150` lines) with zero stale pointers.
- `CLAUDE.md` contains strictly the single import line `@AGENTS.md`.
- `.clinerules` points cleanly to `AGENTS.md` and `.agents/skills/`.
- Total initial bootstrap (`AGENTS.md` + `CLAUDE.md` + `docs/decisions/INDEX.md` + Tier 1 metadata of all skills) stays well below `32 KiB` (`32,768` bytes).

## 2. Living Documentation & ADR Integrity
- Every relative markdown link in root/nested `AGENTS.md` and `docs/` resolves to an existing file on disk.
- Every `docs/specs/###-feature/spec.md` begins with valid YAML frontmatter (`feature`, `version`, `last_updated`, `status`) and contains zero duplicate versioned files (`spec-v2.md`).
- Every `docs/decisions/NNNN-*.md` file (except `0000-template.md`) has a matching 1-line row in `docs/decisions/INDEX.md`.
- Zero `status: accepted` ADRs were altered in place.
- `docs/architecture.md` matches the actual directory topology and layer boundaries.

## 3. Skill Packaging & Multi-Tool Adapter Hygiene
- Every skill in `.agents/skills/*` passes `skills-validate` (valid frontmatter, `< 500` lines, verbatim §1.7 Prompt Injection Defense Block, 100% English, 1-level links only, zero duplicate gatekeeper scripts).
- Multi-tool adapter mirrors (`.claude/skills/`, `.cline/skills/`) match canonical `.agents/skills/` with zero hash drift.

## 4. Protected-Path Separation Rule
- **Agent-Fixable (Bucket A):** Broken doc links, outdated `docs/` prose, `docs/decisions/INDEX.md` alignment, orphan legacy docs.
- **Human-Only (Bucket B — Report Only, Never Edit):** `harness/**`, `.githooks/**`, `.github/workflows/**`, `CODEOWNERS`, hook adapter JSONs, and `status: accepted` ADRs.
