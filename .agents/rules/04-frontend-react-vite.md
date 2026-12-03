---
trigger: glob
globs: apps/web/**
description: React 18 + Vite + Tailwind CSS (JSX) architecture, logic/UI separation, and Contract-First API integration.
---

# Frontend React + Vite + Tailwind Rules

## Stack & Language Discipline
- Stack: React 18, Vite, Tailwind CSS, **JavaScript / JSX** (`.jsx` for React components, `.js` for hooks, services, and data modules).
- Do NOT introduce TypeScript files (`.ts`/`.tsx`) unless explicitly requested and approved in a migration plan.

## Structure & Separation of Concerns
Follow the existing `apps/web/src/` layout:
- `src/components/`: Presentational and feature UI components (`.jsx`). Keep them focused on rendering and user interaction.
- `src/hooks/`: Custom hooks (`use*.js`) encapsulating reusable state, browser APIs (e.g., `useSpeech.js`), and async data-fetching logic.
- `src/services/` (or `src/api/`): Centralized HTTP client and endpoint modules when integrating with the .NET backend. Never scatter raw `fetch()` calls directly inside UI components.
- `src/data/`: Static fallback/mock data modules.

## Contract-First API Alignment
- Request payloads, query parameters, and response fields MUST strictly match the frozen API Contract / Swagger DTOs from `SpeakingMatrix.Api`.
- Read API base URLs from Vite environment variables (`import.meta.env.VITE_API_BASE_URL`). Never hardcode production URLs or auth secrets in frontend code.
- Handle loading, empty, and error states explicitly in UI components.

## Styling & Verification
- Use Tailwind CSS utility classes consistently with `tailwind.config.js` and `src/index.css`; avoid adding unnecessary inline styles or external CSS frameworks.
- After frontend edits, verify the production bundle compiles cleanly:
  `npm --prefix apps/web run build`