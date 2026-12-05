# State Management, API Layer & Error Handling

## State Categories

Choose the narrowest state layer that fits the data:

1. **Component State:** Use `useState` or `useReducer` for local UI state scoped to a component or small subtree.
2. **Global Client State:** Use **Zustand** for cross-cutting client UI state (e.g., toast notifications in `src/components/ui/notifications/notifications-store.ts`). Avoid putting server data in Zustand.
3. **Server Cache State:** Use **TanStack Query** (`@tanstack/react-query`) for all remote/server data fetching, caching, and mutations (`src/lib/react-query.ts`).
4. **Form State:** Use **React Hook Form** + **Zod** (`@hookform/resolvers/zod`) with the shared form primitives in `src/components/ui/form/`.
5. **URL State:** Use **React Router** (`useSearchParams`, route params) for pagination, filters, and shareable UI state.

## API Layer Pattern

- **Single API client:** All HTTP requests go through the preconfigured Axios instance `api` in `src/lib/api-client.ts` (sets `baseURL: env.API_URL`, `Accept: application/json`, and attaches `Authorization: Bearer <token>`).
- **Colocated endpoint modules:** In each feature's `api/` folder, keep types/Zod schemas, the fetcher function, and the React Query hook together:
  - **Queries:** Export a fetcher, a `queryOptions(...)` helper (for reuse in loaders/prefetching/invalidation), and a `use<Resource>` hook accepting `QueryConfig<typeof get...>`.
  - **Mutations:** Export a Zod input schema + inferred type, a mutation fetcher, and a `use<Action>` hook accepting `MutationConfig<typeof ...>` that invalidates relevant `queryKey`s on `onSuccess`.
- **Auth:** Authentication state and hooks (`useUser`, `useLogin`, `useLogout`, `useRegister`, `AuthLoader`, `ProtectedRoute`) are configured via `react-query-auth` in `src/lib/auth.tsx`.

## Error Handling

- **API interceptor & `BaseResponse<T>` envelope:** `src/lib/api-client.ts` automatically unwraps `BaseResponse<T>` (`{ code, data, error, details }`) to return `data` (and passes through unwrapped payloads safely). On errors, it prioritizes `error.response?.data?.error` (matching `.NET` `ExceptionHandlingMiddleware`, including HTTP 500 `{ error }`) and triggers a toast via `useNotifications.getState().addNotification(...)`. On `401`, it redirects to `paths.auth.login.getHref(redirectTo)` unless already on login.
- **In-app error boundaries:** Use `react-error-boundary` (`src/components/errors/main.tsx` at app root) and React Router `ErrorBoundary` exports on routes (e.g., `src/app/routes/app/root.tsx`) to contain rendering failures locally.
