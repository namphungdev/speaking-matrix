---
trigger: glob
globs: apps/web/**
description: React 18 + Vite + TypeScript (Bulletproof React) architecture, ESLint feature boundaries, OpenAPI Contract-First layer, and quality gates.
---

# Frontend React + Vite + TypeScript Rules (`apps/web`)

## Stack & Language Discipline
- Stack: React 18, Vite 5, **TypeScript (strict)**, Tailwind CSS (`apps/web/tailwind.config.cjs`, `apps/web/src/index.css`), Radix UI, TanStack Query, Axios, Zod, Zustand, Vitest + MSW.
- Always use **`yarn`** (never `npm` or `pnpm`) and LF line endings (`linebreak-style: unix`).
- Reference `apps/web/docs/` as **read-only**; Root `/docs/` (`docs/sop.md`, `docs/specs/###-feature/`, `docs/specs/_shared/design-tokens.md`, `docs/plans/`) and `contracts/openapi.yaml` always take precedence.

## Bulletproof React Boundaries
- **Unidirectional flow (`shared -> features -> app`):**
  - `src/components`, `src/hooks`, `src/lib`, `src/types`, `src/utils` NEVER import from `src/features` or `src/app`.
  - `src/features/*` NEVER import from `src/app` or sibling features.
  - No barrel files (`index.ts`) inside `src/features/*`; import target files directly using `@/` alias.
- **ESLint Boundary Rule:** Every new feature under `apps/web/src/features/<feature>/` MUST register its `import/no-restricted-paths` zone in `apps/web/.eslintrc.cjs`.
- **Browser / Hardware Hooks:** Place Web Speech API, Microphone, MediaRecorder, or Audio hooks in `apps/web/src/lib/` or `apps/web/src/hooks/`, NEVER inside `src/features/<feature>/api/`.
- **Naming:** `kebab-case` for files/folders (`eslint-plugin-check-file`), `PascalCase` for React components.

## Contract-First API & Styling
- Import generated API types from `apps/web/src/types/openapi.generated.ts` (generated from `contracts/openapi.yaml` via `yarn contract:gen`); never hand-write duplicate API DTOs.
- Use shared `api` client (`apps/web/src/lib/api-client.ts`, reading `VITE_APP_API_URL`) + Zod schemas + TanStack Query hooks in `apps/web/src/features/<feature>/api/`.
- Translate `docs/specs/###-feature/prototype.html` cleanly into React components using `docs/specs/_shared/design-tokens.md` tokens; never copy-paste raw prototype HTML.
- Explicitly handle all required UI states: **Populated / Empty / Loading / Error / Validation**. Zero inline lint disables (`[BS-1]`).
