# Visual Contract Quality Checklist (Step 2 — `np-prototype`)

Verify every item below before presenting `docs/specs/###-feature/prototype.html` at Gate 2:

## 1. Self-Contained Browser Execution
- Opens directly from the local filesystem (`file://`) with zero build step and zero runtime console errors.
- Contains realistic domain mock data (no `"Lorem ipsum"` or ambiguous `"Item 1"` placeholders).
- Makes zero edits to production application source trees.

## 2. Design System Consistency
- Matches color palette, surface treatments, spacing scale, typography, and navigation chrome defined in `docs/specs/_shared/`.
- Maintains consistent header/sidebar/footer structure with any previously locked prototypes.
- Responsive behavior is clear across desktop and mobile viewports.

## 3. Complete Interactive State Coverage
- **Populated Data:** Shows realistic multi-item lists, detail views, badges, sorting/filtering, and primary actions.
- **Empty State:** Explains why no data exists and offers a clear primary action.
- **Loading State:** Displays layout-preserving skeletons (prevents jarring layout shift).
- **Error State:** Shows actionable error messaging aligned with expected API failure modes plus a retry button.
- **Modals / Forms / Validation:** Demonstrates required vs. optional inputs, inline field validation messages, and confirmation dialogs.

## 4. Consumer-First Data Clarity (Handoff to Step 3)
- Every displayed attribute, status enum, date/number format, pagination indicator, and form input is visibly labeled so Step 3 (`np-contract-freeze`) can derive exact OpenAPI schemas without guesswork.
- Role-restricted buttons or sections clearly note their visibility rules matching `spec.md`.
