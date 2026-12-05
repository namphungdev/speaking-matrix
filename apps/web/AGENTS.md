# Web Frontend Agent Instructions (`apps/web`)

## 1. Project Overview & Documentation Boundary
- **App:** Speaking Matrix Frontend (`apps/web/`) — **React 18 + Vite + TypeScript (strict)** based on **Bulletproof React**, managed with **`yarn`**.
- **Read-Only Template Reference (`apps/web/docs/`):** `project-structure.md`, `components-styling.md`, `state-and-api.md`, `testing.md`. Use only to look up template patterns; **NEVER** store business specs, contracts, prototypes, or plans here.
- **SSOT & Precedence:** All feature specs (`docs/specs/`), API contracts (`docs/contracts/`), design rules (`docs/design-rules.md`), prototypes (`docs/prototypes/`), and FE plans (`docs/plans/<feature>-fe-plan.md`) live at **Root `/docs/`**. If `apps/web/docs/` conflicts with Root `/docs/`, **Root `/docs/` always wins**.
- **Approval Gate:** Follow the Root `AGENTS.md` Plan Approval Gate before editing `apps/web/src/`.

## 2. Tech Stack
- **Core:** React 18, TypeScript (strict), Vite 5, React Router v7
- **Styling & UI:** Tailwind CSS (`apps/web/tailwind.config.cjs`, `apps/web/src/index.css`), Radix UI primitives, Lucide React, Storybook
- **State & Data:** TanStack Query, Axios (`apps/web/src/lib/api-client.ts`), Zustand, React Hook Form, Zod, `react-query-auth`
- **Testing & Tooling:** Vitest, React Testing Library, MSW, Playwright, ESLint (`apps/web/.eslintrc.cjs`), Prettier, Plop

## 3. Verification Commands (run inside `apps/web/`)
Always use `yarn` (never `npm` or `pnpm`). Before finishing any frontend change, all 4 quality gates must PASS:
```bash
yarn check-types
yarn lint
yarn test --run
yarn build
```
Other commands: `yarn install`, `yarn dev`, `yarn generate`, `yarn storybook`, `yarn test-e2e`.

## 4. Architecture & Coding Rules
1. **Unidirectional flow (`shared -> features -> app`):**
   - `apps/web/src/components`, `apps/web/src/hooks`, `apps/web/src/lib`, `apps/web/src/types`, `apps/web/src/utils` must never import from `apps/web/src/features` or `apps/web/src/app`.
   - `apps/web/src/features/*` must never import from `apps/web/src/app` or from other features.
   - `apps/web/src/app/*` composes features and shared modules.
2. **Mandatory ESLint boundary update:** Whenever you add a new feature under `apps/web/src/features/<feature-name>/`, you **must** add a corresponding `import/no-restricted-paths` zone in `apps/web/.eslintrc.cjs`:
   ```js
   {
     target: './src/features/<feature-name>',
     from: './src/features',
     except: ['./<feature-name>'],
   },
   ```
3. **Browser / Hardware API Separation:** Hooks wrapping browser or hardware APIs (e.g., Web Speech API, Microphone / MediaRecorder, AudioContext) MUST live in `apps/web/src/lib/` or `apps/web/src/hooks/`, NEVER mixed into `apps/web/src/features/<feature>/api/`.
4. **No barrel files in features:** Import directly from feature files (e.g., `@/features/auth/components/login-form`), not `index.ts`.
5. **Naming & imports:** Use `kebab-case` for all files and folders (`eslint-plugin-check-file`), `PascalCase` for React components, `@/` path aliases for `apps/web/src/` imports, and LF line endings.
6. **API & state conventions:** Use the shared `api` client (`apps/web/src/lib/api-client.ts`, reading `VITE_APP_API_URL`) + TypeScript types + Zod schemas + TanStack Query hooks in `apps/web/src/features/<feature>/api/`; use Zustand only for global client UI state.
