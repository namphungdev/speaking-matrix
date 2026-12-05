---
trigger: glob
globs: apps/web/**
description: React 18 + Vite + TypeScript (Bulletproof React) architecture, ESLint feature boundaries, Contract-First API layer, and yarn quality gates.
---

# Frontend React + Vite + TypeScript Rules (`apps/web`)

## Stack & Language Discipline
- Stack: React 18, Vite 5, **TypeScript (strict)**, Tailwind CSS (`apps/web/tailwind.config.cjs`, `apps/web/src/index.css`), Radix UI, TanStack Query, Axios, Zod, Zustand, Vitest + MSW.
- Always use **`yarn`** (never `npm` or `pnpm`) and LF line endings (`linebreak-style: unix`).
- Reference `apps/web/docs/` (`project-structure.md`, `components-styling.md`, `state-and-api.md`, `testing.md`) as **read-only**; Root `/docs/` (`docs/design-rules.md`, `docs/specs/`, `docs/contracts/`, `docs/prototypes/`, `docs/plans/`) always takes precedence.

## Bulletproof React Boundaries
- **Unidirectional flow (`shared -> features -> app`):**
  - `src/components`, `src/hooks`, `src/lib`, `src/types`, `src/utils` NEVER import from `src/features` or `src/app`.
  - `src/features/*` NEVER import from `src/app` or sibling features.
  - No barrel files (`index.ts`) inside `src/features/*`; import target files directly using `@/` alias.
- **ESLint Boundary Rule:** Every new feature under `apps/web/src/features/<feature>/` MUST register its `import/no-restricted-paths` zone in `apps/web/.eslintrc.cjs`.
- **Browser / Hardware Hooks:** Place Web Speech API, Microphone, MediaRecorder, or Audio hooks in `apps/web/src/lib/` or `apps/web/src/hooks/`, NEVER inside `src/features/<feature>/api/`.
- **Naming:** `kebab-case` for files/folders (`eslint-plugin-check-file`), `PascalCase` for React components.

## Contract-First API & Styling
- Use shared `api` client (`apps/web/src/lib/api-client.ts`, reading `VITE_APP_API_URL`) + TypeScript types + Zod schemas + TanStack Query hooks in `apps/web/src/features/<feature>/api/` matching `docs/contracts/<feature>.json` (`camelCase`).
- Map `:root` design tokens from `docs/design-rules.md` into `apps/web/src/index.css` and `apps/web/tailwind.config.cjs`; never copy-paste raw prototype HTML into `src/`.
- Explicitly handle all 4 UI states: **Default / Loading / Empty / Error**.

## Automated Quality Gate (run inside `apps/web/`)
Before finishing any frontend edit, all 4 checks must exit `0`:
`yarn check-types && yarn lint && yarn test --run && yarn build`
