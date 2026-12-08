# Web Frontend Agent Instructions (`apps/web`)

## 1. Project Overview & Documentation Boundary
- **App:** Speaking Matrix Frontend (`apps/web/`) — **React 18 + Vite 5 + TypeScript (strict)** based on **Bulletproof React**, managed with **`yarn`**.
- **Read-Only Template Reference (`apps/web/docs/`):** `project-structure.md`, `components-styling.md`, `state-and-api.md`, `testing.md`. Use only to look up template patterns; **NEVER** store business specs, contracts, prototypes, or plans here.
- **SSOT & Precedence:** Canonical API contract lives at [contracts/openapi.yaml](../../contracts/openapi.yaml); feature specs and visual contracts live at `docs/specs/###-feature/{spec.md,prototype.html}`; shared tokens live at [docs/specs/_shared/design-tokens.md](../../docs/specs/_shared/design-tokens.md); execution plans live at `docs/plans/YYYYMMDD-HHMM-<feature>.md`. Root `/docs/` always overrides `apps/web/docs/`.
- **Plan Approval Gate:** Follow `docs/sop.md` Step 4 (`Plan Tasks -> Human Approval -> Execute`) before editing `apps/web/src/`.

## 2. Tech Stack
- **Core:** React 18, TypeScript (strict), Vite 5, React Router v7
- **Styling & UI:** Tailwind CSS (`apps/web/tailwind.config.cjs`, `apps/web/src/index.css`), Radix UI primitives, Lucide React, Storybook
- **State & Data:** TanStack Query v5, Axios (`apps/web/src/lib/api-client.ts`), Zustand, React Hook Form, Zod, `react-query-auth`
- **Contracts & Codegen:** `@redocly/cli` (offline OpenAPI lint) + `openapi-typescript` (generates `apps/web/src/types/openapi.generated.ts` from `../../contracts/openapi.yaml`)
- **Testing & Tooling:** Vitest, React Testing Library, MSW v2, Playwright, ESLint (`apps/web/.eslintrc.cjs`), Prettier, Plop

## 3. Verification & Codegen Commands (run inside `apps/web/`)
Before finishing any frontend change, all quality gates must PASS (`exit 0`):
```bash
yarn check-types
yarn lint
yarn test --run
yarn build
```
Contract & other commands:
- **Lint OpenAPI contract:** `yarn contract:lint`
- **Regenerate FE TypeScript types from contract:** `yarn contract:gen`
- **Dev / E2E / Generators:** `yarn dev`, `yarn generate`, `yarn storybook`, `yarn test-e2e`
- **Windows Sandbox Note:** If Corepack `yarn` hits `EPERM` reading `%LOCALAPPDATA%\Yarn\Config`, `harness/checks/run-all.mjs` invokes `apps/web/node_modules/.bin/*` directly via Node.js.

## 4. Architecture & Coding Rules
1. **Unidirectional flow (`shared -> features -> app`):**
   - `apps/web/src/components`, `src/hooks`, `src/lib`, `src/types`, `src/utils` must never import from `src/features` or `src/app`.
   - `apps/web/src/features/*` must never import from `src/app` or sibling features.
   - `apps/web/src/app/*` composes features and shared modules.
2. **Mandatory ESLint boundary update:** Whenever adding a new feature under `apps/web/src/features/<feature-name>/`, add its `import/no-restricted-paths` zone in `apps/web/.eslintrc.cjs`:
   ```js
   {
     target: './src/features/<feature-name>',
     from: './src/features',
     except: ['./<feature-name>'],
   },
   ```
3. **Contract-First Types & Zero Duplicate DTOs:** Import API request/response types from `apps/web/src/types/openapi.generated.ts`. Delete any hand-written duplicate API DTO interfaces after running `yarn contract:gen`.
4. **Browser / Hardware API Separation:** Hooks wrapping browser or hardware APIs (Web Speech API, Microphone / MediaRecorder, AudioContext) MUST live in `apps/web/src/lib/` or `apps/web/src/hooks/`, NEVER inside `apps/web/src/features/<feature>/api/`.
5. **No barrel files in features:** Import directly from feature files (e.g., `@/features/auth/components/login-form`), not `index.ts`.
6. **Naming & formatting:** `kebab-case` for files/folders (`eslint-plugin-check-file`), `PascalCase` for React components, `@/` path aliases, LF line endings, and zero inline lint disables (`[BS-1]`).
7. **UI States & Mock-to-Real Wiring:** Implement all approved states (Populated / Empty / Loading / Error / Validation) using shared `api` client (`VITE_APP_API_URL`) + MSW mock fixtures in Step 4 and live BE endpoints in Step 6.
