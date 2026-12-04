---
name: np-react-ui
description: Builds React 18 + Vite + Tailwind CSS JSX frontend features using a Mock-First 3-tier service/hook/component architecture aligned with Contract-First API specs. Use when implementing UI components, custom hooks, apiClient, or mock services in apps/web.
---

# NP React UI (Mock-First & Contract-Aligned)

## 1. Pre-Flight & Contract Alignment
- Read the frozen `docs/specs/<NNN>-<feature-slug>.md` (API Contract & UI State Mapping) and `apps/web/specs/prototype.html` (or Figma) if present.
- **No Contract Drift:** Request payloads and response property names MUST match the `camelCase` JSON Contract in the Spec 100%.

## 2. Three-Tier Frontend Architecture (`apps/web/src/`)
Build in order without mixing API calls into UI components:
1. **Shared HTTP Client (`src/services/apiClient.js`):** Create once if missing.
   - Read base URL from `import.meta.env.VITE_API_BASE_URL` (no hardcoded URLs/secrets).
   - Attach `Authorization: Bearer <token>` when present.
   - Unwrap `BaseResponse<T>` (`{ code, data, error, details }`) and normalize errors into `{ code, message, details }`.
2. **Feature Service (`src/services/<feature>Service.js`):**
   - Support **Mock-First mode** (e.g., via flag or initial mock implementation) returning Promises with exact Contract DTOs and the same `{ code, message, details }` error shape as `apiClient.js` so UI/Hooks never change when switching to Real API.
3. **Custom Hook (`src/hooks/use<Feature>.js`):**
   - Manage `data`, `loading`, `error` states, `AbortController` cleanup, and call only `<feature>Service.js` (never raw `fetch`).
4. **UI Components (`src/components/*.jsx`):**
   - Pure `.jsx` + Tailwind CSS matching existing styling.
   - Consume state/actions strictly through hooks/services.
   - Render all 4 states explicitly: `loading`, `empty`, `error`, `success`.

## 3. Verification
- Run `npm --prefix apps/web run build` and confirm 0 errors.
