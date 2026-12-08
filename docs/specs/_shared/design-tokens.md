# Shared Design Tokens & Visual System (`docs/specs/_shared/`)

> Referenced by Step 2 (`np-prototype`) Reuse Check and Step 4 (`np-plan` / `np-execute` with `task_type: frontend`). Keep in sync with `apps/web/src/index.css` and `apps/web/tailwind.config.cjs`.

## 1. Visual Language
- **Theme Family:** Liquid Glass UI (translucent surfaces, crisp hairline borders, high-contrast accessible typography).
- **Layout Primitives:** Responsive desktop-first workspace shell with persistent navigation header, clear focus rings, and graceful mobile stacking.

## 2. Required Interactive States (Every UI Feature)
Every `docs/specs/###-feature/prototype.html` and production feature screen MUST explicitly model:
1. **Populated Data**
2. **Empty State** (clear guidance + primary CTA)
3. **Loading State** (layout-preserving skeletons)
4. **Error State** (recoverable message mapped to contract error envelope + retry action)
5. **Validation / Modal / Form States** (inline field feedback matching contract constraints)
