---
name: np-react-ui
description: Builds React 18 + Vite + TypeScript (Bulletproof React) frontend features aligned with Canvas-Driven prototypes and Contract-First JSON specs. Use when implementing feature API layers, Zod schemas, TanStack Query hooks, Radix/Tailwind components, or ESLint feature boundaries in apps/web.
---

# NP React UI (Bulletproof React + Canvas-Driven Contract)

## 1. Pre-Flight & Contract Alignment
- Read `docs/specs/<feature>.md`, `docs/contracts/<feature>.json`, `docs/design-rules.md`, `docs/prototypes/<feature>.html` (if present), and `docs/plans/<feature>-fe-plan.md`.
- **No Contract Drift:** Request payloads and response fields MUST match `docs/contracts/<feature>.json` (`camelCase`) 100%.
- **No Raw HTML Copy-Paste:** Reconstruct UI cleanly with React + TypeScript + Tailwind tokens (`apps/web/src/index.css`, `apps/web/tailwind.config.cjs`) + Radix UI primitives.

## 2. Bulletproof React Implementation (`apps/web/`)
1. **ESLint Feature Boundary:** Add the new `./src/features/<feature>` zone to `import/no-restricted-paths` in `apps/web/.eslintrc.cjs`.
2. **Typed API Layer (`apps/web/src/features/<feature>/api/`):**
   - Use shared `api` client (`@/lib/api-client`, reading `VITE_APP_API_URL` and attaching `Authorization: Bearer`).
   - Define TypeScript types, Zod validation schemas, Axios fetchers, and TanStack Query hooks (`useQuery`/`useMutation`).
   - For unit/integration tests, add MSW handlers in `apps/web/src/testing/mocks/` so `yarn test --run` runs offline without the BE server.
3. **Browser / Hardware Hooks:** Place Web Speech API, Microphone, MediaRecorder, or Audio hooks in `apps/web/src/lib/` or `apps/web/src/hooks/` (never inside `features/<feature>/api/`).
4. **UI Components (`apps/web/src/features/<feature>/components/`):**
   - Strict TypeScript (`.tsx`), `kebab-case` filenames, `PascalCase` components, no barrel files (`index.ts`), `@/` imports, LF line endings.
   - Handle all 4 states explicitly: **Default / Loading / Empty / Error**.

## 3. Automated Quality Gate (run inside `apps/web/`)
All 4 checks must exit `0`:
```bash
yarn check-types
yarn lint
yarn test --run
yarn build
```
