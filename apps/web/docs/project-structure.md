# Project Structure & Architecture

This template follows a feature-based, unidirectional architecture tailored for **React + Vite + TypeScript**.

## Top-Level `src/` Layout

```text
src/
├── app/          # Application layer (routes, providers, router)
├── assets/       # Static assets (images, icons, fonts)
├── components/   # Shared UI, layout, SEO, and error components
├── config/       # Global configuration, env variables, route paths
├── features/     # Self-contained feature modules (e.g., auth)
├── hooks/        # Shared React hooks
├── lib/          # Preconfigured third-party libraries (api-client, auth, react-query)
├── stores/       # Global client state stores (if needed outside components)
├── testing/      # Test utilities, MSW handlers, data generators, setup
├── types/        # Shared TypeScript types
└── utils/        # Shared utility functions
```

## Feature Module Structure

Each feature in `src/features/<feature-name>/` is self-contained and only includes the folders it needs:

```text
src/features/<feature-name>/
├── api/          # API request functions, Zod schemas, React Query hooks
├── assets/       # Feature-specific static assets
├── components/   # Feature-specific UI components
├── hooks/        # Feature-specific hooks
├── stores/       # Feature-specific state stores
├── types/        # Feature-specific TypeScript types
└── utils/        # Feature-specific utilities
```

- **No barrel files in features:** Do not create `index.ts` re-export barrels inside `src/features/*`. Import files directly (e.g., `@/features/auth/components/login-form`) so Vite tree-shaking and HMR stay fast and predictable.
- **Naming conventions:** All files and folders use `kebab-case` (enforced by ESLint `eslint-plugin-check-file`). Components use `PascalCase` in code; hooks use `use-kebab-case.ts`; use `@/` path alias for `src/` imports.

## Unidirectional Dependency Flow

Code must flow in one direction:

```text
shared (components, hooks, lib, types, utils)  ──▶  features  ──▶  app
```

- **Shared modules** (`src/components`, `src/hooks`, `src/lib`, `src/types`, `src/utils`) cannot import from `src/features` or `src/app`.
- **Features** (`src/features/*`) can import from shared modules, but cannot import from `src/app` or from other features (no cross-feature imports).
- **App** (`src/app/*`) composes features and shared modules into routes and layouts.

## Enforcing Boundaries in `.eslintrc.cjs`

Architecture boundaries are enforced by ESLint (`import/no-restricted-paths` and `import/no-cycle`).

**Mandatory rule when adding a new feature:** Whenever you create `src/features/<new-feature>/`, add a zone entry in `.eslintrc.cjs` under `import/no-restricted-paths`:

```js
{
  target: './src/features/<new-feature>',
  from: './src/features',
  except: ['./<new-feature>'],
},
```
