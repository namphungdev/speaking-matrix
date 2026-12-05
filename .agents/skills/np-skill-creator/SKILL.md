---
name: np-skill-creator
description: Creates, scaffolds, refactors, and validates Agent Skills inside .agents/skills/ following the official Agent Skills open specification and project np- naming conventions. Use when asked to create a new skill, turn a workflow into a reusable skill, or update an existing skill.
---

# NP Skill Creator

Create and maintain Agent Skills that comply with the official Agent Skills specification and this repository's Starter Kit standards.

## Reference Loading (Progressive Disclosure)

Load reference files based on the task to avoid unnecessary token usage:
- **Always read:** [Official Specification](references/specification.md)
- **Create Mode (new skill) or major refactor:** Also read [Best Practices](references/best-practices.md) and [Skill Template](assets/SKILL-template.md).
- **Writing or tuning `description`:** Also read [Optimizing Descriptions](references/optimizing-descriptions.md).
- **Minor Update Mode (small edits to existing body/guardrails):** Skip the optional references above unless the edit touches frontmatter or structure.

## Hard Constraints (Non-negotiable)

1. **Location & Folder Match:** Place every skill at `.agents/skills/<skill-name>/SKILL.md`. The frontmatter `name` field must **exactly match** the parent directory name.
2. **Naming Format:**
   - Length: 1–64 characters.
   - Characters: lowercase `a-z`, `0-9`, and single hyphens (`-`) only.
   - No leading hyphen, no trailing hyphen, no consecutive hyphens (`--`).
   - Must start with the project prefix `np-` (e.g., `np-spec`, `np-plan`, `np-backend`).
3. **Description Quality:**
   - Length: 1–1024 characters (non-empty).
   - Must clearly state **what** the skill does and **when** to trigger it (include concrete trigger keywords).
4. **Progressive Disclosure:**
   - Keep `SKILL.md` concise and strictly **under 500 lines**.
   - Move detailed schemas, long checklists, templates, or executable code into `references/`, `assets/`, or `scripts/`.
   - Use relative paths from the skill root and keep references **1 folder level deep** (e.g., `references/guide.md`).
5. **No Unapproved Writes:** Never generate or overwrite skill files before the user approves the proposed structure and frontmatter.

## Workflow

### Step 1: Clarify Scope & Mode
- Determine whether this is **Create Mode** (new skill) or **Update Mode** (minor edit vs. major refactor of an existing skill).
- Load only the references required for the detected mode.
- If the skill's inputs, outputs, guardrails, or trigger conditions are ambiguous, ask concise clarifying questions before drafting.
- Identify whether the skill needs supplementary folders (`references/`, `scripts/`, or `assets/`).

### Step 2: Propose Blueprint (Approval Gate)
Present a compact proposal and **stop to wait for user approval**:
1. Target directory tree under `.agents/skills/<skill-name>/` (or exact diff summary in Update Mode).
2. Draft YAML frontmatter (`name`, `description`, and any optional fields if needed).
3. Outline of the main sections, guardrails, and verification steps.

### Step 3: Author Skill Files
After receiving explicit approval:
1. Create or update `SKILL.md` (using [Skill Template](assets/SKILL-template.md) in Create Mode).
2. Create or update any planned files in `references/`, `scripts/`, or `assets/` and verify every relative link in `SKILL.md` points to an existing file.
3. For skills that modify code or docs, include explicit rules for both **Create Mode** and **Update Mode** so re-running the skill does not overwrite valid existing work.

### Step 4: Validation Gate (Mandatory)
Run the bundled validation script from the repository root:

```powershell
powershell -ExecutionPolicy Bypass -File .agents/skills/np-skill-creator/scripts/validate-skill.ps1 -Path .agents/skills/<skill-name>
```

- Do **not** report completion until the script exits with code `0` (`Result: PASSED`).
- Fix all `[FAIL]` errors and re-run.
- Review any `[WARN]` messages and resolve them if applicable.