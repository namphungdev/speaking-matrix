# <Product Name> — Product Requirements Document (PRD)

> **Status:** Draft | Locked (`YYYY-MM-DD`)  
> **Owner:** Product Owner (Human)

## 1. Product Vision & Problem Statement
- **Problem:** Concise statement of the user pain point being solved.
- **Vision:** What success looks like for users once the product is live.
- **Success Metrics:** 2–4 measurable product outcomes.

## 2. Target Users & Roles
| Persona / Role | Primary Goals | Key Constraints / Environment |
| :--- | :--- | :--- |
| `<Role 1>` | `<Primary workflow goal>` | `<Device, browser, connectivity, skill level>` |
| `<Role 2>` | `<Primary workflow goal>` | `<Constraints>` |

## 3. Core Capability Map & MVP Cutline
| ID | Capability | Priority | Candidate Feature Slug | Summary |
| :--- | :--- | :---: | :--- | :--- |
| C1 | `<Capability Name>` | `P0 (MVP)` | `001-<slug>` | `<1-line user value>` |
| C2 | `<Capability Name>` | `P0 (MVP)` | `002-<slug>` | `<1-line user value>` |
| C3 | `<Capability Name>` | `P1 (Post-MVP)` | `003-<slug>` | `<1-line user value>` |

### MVP Release Cutline
- **In MVP (`P0`):** Capabilities required for the first end-to-end usable release.
- **Deferred (`P1/P2`):** Capabilities explicitly postponed until after MVP validation.

## 4. Non-Functional & Security Expectations
- **Authentication & Authorization:** High-level identity and role isolation model.
- **Data Privacy & Retention:** Sensitive user data boundaries (never log PII or secrets).
- **Platform & Accessibility:** Target browsers, responsive breakpoints, hardware permissions (if any), and accessibility baseline.
- **Performance & Reliability:** Key latency or availability expectations.

## 5. Explicit Out-of-Scope Boundaries
- `<Non-goal 1 — why excluded from current phase>`
- `<Non-goal 2 — why excluded from current phase>`

## 6. Open Decisions (Resolve Before Lock)
- [ ] `<Decision item 1>`
