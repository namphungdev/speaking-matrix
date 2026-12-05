# Components & Styling

## Component Guidelines

- **Colocation:** Keep components, hooks, styles, and state as close as possible to where they are used.
- **Single responsibility:** Extract distinct UI units into separate components instead of writing nested `render*()` helper functions inside a component.
- **Composition over prop drilling:** When a component accumulates too many props, split it or compose via `children` and slots (see `src/components/ui/dialog/confirmation-dialog/confirmation-dialog.tsx`).
- **Wrap third-party components:** Wrap external primitives (e.g., router links in `src/components/ui/link/link.tsx`) so future library changes stay isolated.

## UI Primitives & Styling

- **Tailwind CSS** is the primary styling solution, combined with `class-variance-authority` (`cva`) and `cn` (`src/utils/cn.ts`) for variants and class merging.
- **Headless primitives:** Interactive UI primitives in `src/components/ui/` are built with **Radix UI** (`@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-label`, `@radix-ui/react-slot`, `@radix-ui/react-switch`) and **Lucide React** icons following the ShadCN-style copy-into-codebase pattern.
- **Storybook:** Component stories (`*.stories.tsx`) live alongside UI components for isolated development (`yarn storybook`).

## Component Generator (Plop)

Use the Plop generator (`generators/component/index.cjs`, configured in `plopfile.cjs`) to scaffold new components with consistent files (`index.ts`, `<name>.tsx`, `<name>.stories.tsx`):

```bash
yarn generate
```

- Choosing `components` places the component in `src/components/<folder>/<component-name>/` (`index.ts` is allowed for shared UI primitives in `components/ui/`).
- Choosing a feature places the component in `src/features/<feature>/components/<component-name>/` — **delete the generated `index.ts`** to comply with the *No barrel files in features* rule.
