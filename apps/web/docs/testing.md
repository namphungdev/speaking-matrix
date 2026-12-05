# Testing Strategy

This template uses **Vitest**, **React Testing Library**, **MSW (Mock Service Worker)**, and **Playwright**.

## Testing Pyramid

1. **Integration Tests (primary focus):** Test full feature flows and route components with real providers and MSW network interception using `renderApp` from `src/testing/test-utils.tsx`.
2. **Unit Tests:** Test shared UI components, hooks, and utilities in isolation (e.g., `src/hooks/__tests__/use-disclosure.test.ts`, `src/lib/__tests__/authorization.test.tsx`).
3. **E2E Tests:** Test critical user journeys end-to-end in `e2e/tests/` using Playwright against the Vite app and mock server (`mock-server.ts`).

## Key Testing Conventions

- **Test behavior, not implementation details:** Query by accessible roles/labels/text via Testing Library rather than internal state or CSS classes.
- **Mock HTTP, not `fetch`/Axios:** Define request handlers in `src/testing/mocks/handlers/` backed by `@mswjs/data` models (`src/testing/mocks/db.ts`) and `@ngneat/falso` generators (`src/testing/data-generators.ts`).
- **Test setup:** `src/testing/setup-tests.ts` starts the MSW Node server (`src/testing/mocks/server.ts`), initializes/resets the in-memory DB, and cleans up Testing Library between tests.
- **Colocation:** Place unit/integration tests in `__tests__/*.test.ts(x)` next to the modules they verify.

## Commands

```bash
# Run unit & integration tests (single run)
yarn test --run

# Run unit & integration tests in watch mode
yarn test

# Run E2E tests (starts mock server via pm2 + Playwright)
yarn test-e2e
```
