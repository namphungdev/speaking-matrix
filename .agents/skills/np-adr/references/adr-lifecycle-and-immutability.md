# ADR Lifecycle, Immutability & Policy Encoding (`np-adr`)

## 1. One Decision = One File
- Every architectural decision lives in its own numbered markdown file inside `docs/decisions/NNNN-<kebab-slug>.md`.
- Never merge unrelated architectural decisions into a single ADR file, and never append new decisions to `docs/architecture.md` without an ADR.

## 2. Strict Accepted ADR Immutability (`AGENT_HARNESS_STANDARD.md` §1.5)
- Once a Human sets YAML frontmatter `status: accepted`, that ADR file is permanently immutable.
- Layer 2 `PreToolUse` inspects existing `docs/decisions/*.md` frontmatter and blocks any write/edit/delete targeting a `status: accepted` file with `exit code 2`.
- When new requirements contradict an accepted ADR, halt implementation immediately and create a new file `docs/decisions/MMMM-<new-slug>.md` with `status: draft` and `supersedes: "NNNN"`.

## 3. Encoding Mechanical Rules Into `harness/policy.yaml`
- Whenever an ADR defines an enforceable structural invariant (such as pinned library versions, forbidden layer dependencies, protected branches, or path rules), document the rule in the ADR's `Consequences` section.
- Agents MUST NOT edit `harness/policy.yaml` or `harness/checks/` directly. Output the exact YAML snippet for the Human to review and apply in a dedicated governance commit.
