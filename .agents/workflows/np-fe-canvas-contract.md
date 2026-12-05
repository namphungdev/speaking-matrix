---
description: 6-step Canvas-Driven UI & Contract-First workflow for React 18 + Vite + TypeScript (Bulletproof React) in apps/web with Monorepo, ESLint boundary, Tailwind v3, and Quality Gate patches.
---

# Workflow: /np-fe-canvas-contract (Canvas-Driven UI & Contract-First)

Follow Steps 0 → 5 strictly in order. All business artifacts live in **Root `/docs/`** (SSOT); `apps/web/docs/` is Read-Only Template Reference.

## Step 0: Design System Setup (Once per Project)
1. Finalize the Liquid Glass UI Kit on Gemini Pro Web (Canvas) and extract tokens/rules into `docs/design-rules.md`.
2. **[Patch 0 — Token Mapping & Tailwind v3 Guardrail]:**
   - **Tailwind v3.4 syntax ONLY:** Strictly forbid Tailwind v4 directives (`@import "tailwindcss"`, `@theme`).
   - Preserve ShadCN/Radix HSL variables (`--border`, `--card`, `--background`, etc.) in `apps/web/src/index.css` & `apps/web/tailwind.config.cjs`.
   - Prefix all Liquid Glass tokens with `--glass-*` (blur, border, shadow, color, radius) and expose them via `apps/web/tailwind.config.cjs` rather than ad-hoc inline styles.
3. **Human Approval Gate (Step 0):** Present the proposed token mapping diff for `docs/design-rules.md` → `apps/web/src/index.css` & `apps/web/tailwind.config.cjs` and wait for explicit user approval before editing either file.

## Step 1: Freeze Spec & API Contract (SSOT)
1. Write/update the feature specification at `docs/specs/<feature>.md`:
   - Actions, Inputs & Rules, Outputs, Business Errors.
   - Explicit coverage of all 4 UI states: **Default / Loading / Empty / Error**.
   - **Client / Hardware State (if applicable):** Document Microphone / Web Speech API permission states (`prompt | granted | denied | unsupported`) and fallback UX.
2. Freeze the sole API Contract at `docs/contracts/<feature>.json` using compact JSON DTO Contract format (`endpoints`, `method`, `path`, `auth`, `request`, `response`, `errors`) matching `BaseResponse<T>` (`camelCase`).

## Step 2: Build & Freeze UI Prototype
- **Branch A (New screen / complex visual):** Build on Gemini Pro Canvas from `docs/specs/<feature>.md` + `docs/design-rules.md` (+ `docs/contracts/<feature>.json`), then export standalone HTML to `docs/prototypes/<feature>.html`.
  - **STRICT RULE:** `docs/prototypes/<feature>.html` is a visual reference only — **NEVER copy-paste raw HTML into `apps/web/src/`**.
- **Branch B (Small feature / inherits >80% existing layout):** Skip prototype generation and proceed directly to Step 3.

## Step 3: Contract Reconciliation & ReactJS Plan (IDE Agent)
1. Read all 3 SSOT sources simultaneously: `docs/prototypes/<feature>.html` (if Branch A), `docs/specs/<feature>.md`, `docs/contracts/<feature>.json`, plus `docs/design-rules.md` and `apps/web/docs/` (read-only).
2. Perform a **Gap Check** listing any extra/missing/mismatched fields between the prototype and `docs/contracts/<feature>.json`.
   - **[Contract Change Gate]:** If Gap Check or Canvas requires changing `docs/contracts/<feature>.json`, **STOP** for explicit user approval on the updated contract and mark `docs/plans/<feature>-be-plan.md` / Backend for re-sync before proceeding to Step 5.
3. Write the FE implementation plan to `docs/plans/<feature>-fe-plan.md` containing:
   1. **Gap Check Results** (and contract change status).
   2. **Component Breakdown & State Management** following Bulletproof React (`shared -> features -> app`, `kebab-case`, no barrel `index.ts` in `features/`).
   3. **[Patch 3A — ESLint Boundary]:** Exact `import/no-restricted-paths` zone to add in `apps/web/.eslintrc.cjs` for `./src/features/<feature>`.
   4. **[Patch 3B — Typed API Layer]:** Mapping `docs/contracts/<feature>.json` to TypeScript types + Zod schemas + Axios fetchers (`@/lib/api-client`, auto-unwrapping `BaseResponse<T>`) + TanStack Query hooks in `apps/web/src/features/<feature>/api/` + MSW handlers returning `BaseResponse<T>`.
   5. **[Patch 3C — Browser/Hardware Hooks & Vitest Stubs]:** Place Web Speech / Microphone / Audio hooks in `apps/web/src/lib/` or `apps/web/src/hooks/` (never in `features/<feature>/api/`), and list required Vitest stubs for `jsdom` (do not pre-add unused stubs in `setup-tests.ts`).

## Step 4: Human Approval Gate (HARD STOP)
- **STOP IMMEDIATELY** after writing `docs/plans/<feature>-fe-plan.md`.
- Present a concise summary of the Gap Check and Plan to the user.
- **FORBIDDEN:** Do NOT create or edit any file in `apps/web/src/` or `apps/web/.eslintrc.cjs` until the user explicitly approves the plan.

## Step 5: Implement ReactJS & Automated Quality Gate
Execute only after user approval:
1. Implement in `apps/web/src/` strictly following `docs/plans/<feature>-fe-plan.md` and 100% aligned with `docs/contracts/<feature>.json` (add the `apps/web/.eslintrc.cjs` boundary zone first).
2. **[Patch 5 — Automated Quality Gate]:** Run all 4 checks sequentially inside `apps/web/` (or `node .agents/scripts/validate.mjs` at root) and ensure exit code `0`:
   ```bash
   yarn check-types
   yarn lint
   yarn test --run
   yarn build
   ```
3. **Live Integration & Visual Verification:**
   - Confirm `VITE_APP_ENABLE_API_MOCKING=false` in `apps/web/.env.development` when verifying against the live `.NET` backend.
   - Verify Liquid Glass effects and all 4 UI states (**Default / Loading / Empty / Error**) in the browser.
