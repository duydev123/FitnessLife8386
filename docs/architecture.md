# System Architecture

## 1. High-Level Topology
FitnessLife8386 is structured as a three-directory monorepo:
- `client/`: Single React 19 + TypeScript + Vite SPA serving all 5 roles and the Kiosk UI.
- `server/`: Express + TypeScript Modular Monolith API (`/api/v1`).
- `database/`: PostgreSQL 16 schema (`table.sql`), Step 5 physical optimizations (`step5_optimization/`), Step 6 benchmarks (`step6_benchmark/`), and documentation (`hoang_docs/`).
- `design/`: Design tokens (`design-tokens.json`), Stitch screen inventory (`stitch-references.md`), and UI interaction specs (`ui-interactions.md`).
- `docs/`: Technical documentation.

## 2. Frontend Architecture (`client/src/`)
- **Centralized Routing & Guards (`app/router.tsx`, `config/permissions.ts`)**: Role-protected routes and Kiosk route isolation.
- **Shared Layout Shell (`components/layout/`)**: `DashboardLayout`, `Sidebar`, `Header`, `Breadcrumb`, and `KioskLayout`.
- **Reusable UI Primitives (`components/ui/`)**: `Button`, `Card`, `Badge`, `Input`, `Modal`, `Drawer`, `DataTable`, `Calendar`, `Chart`, `LoadingSpinner`, `EmptyState`.
- **Feature Modules (`features/`)**: Business logic, hooks, and feature-specific components grouped by domain (`auth`, `members`, `checkin`, `pos`, `pt`, `inventory`, `branches`, `reports`, `kiosk`).
- **Role-Based Pages (`pages/`)**: Thin page compositions organized by role (`member/`, `front-desk/`, `trainer/`, `branch-manager/`, `headquarters/`, `kiosk/`).
- **Centralized API Client (`services/apiClient.ts`)**: Typed `fetch` wrapper with automatic Bearer token injection and standardized error normalization.

## 3. Backend Architecture (`server/src/`)
- **Modular Monolith (`modules/<domain>/`)**: Each domain module (`auth`, `branches`, `members`, `memberships`, `invoices`, `checkin`, `pt`, `inventory`, `reports`) encapsulates:
  - `*.routes.ts`: Express router + middleware attachment
  - `*.controller.ts`: HTTP request/response mapping
  - `*.service.ts`: Business orchestration and transaction boundaries
  - `*.repository.ts`: Parameterized `pg` SQL queries
  - `*.schema.ts`: Zod request validation schemas
  - `*.types.ts`: Domain DTOs and interfaces
- **Cross-Cutting Middleware (`middleware/`)**:
  - `auth.middleware.ts`: JWT verification (`req.user`)
  - `rbac.middleware.ts`: Role allowlist enforcement
  - `branchScope.middleware.ts`: Enforces `MaChiNhanh` isolation for branch-scoped roles while allowing `headquarters` cross-branch access
  - `validate.middleware.ts`: Zod schema validation for `body`, `query`, and `params`
  - `error.middleware.ts`: Centralized `AppError`, Zod, and PostgreSQL error code mapping (`23505`, `23503`, `23514`, etc.)
- **Authentication Architecture (Proposed)**: Dedicated `TAI_KHOAN`, `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, and `THIET_BI_KIOSK` tables linked to `HOI_VIEN`, `NHAN_VIEN`, and `CHI_NHANH` without altering core domain tables (see [AUTH_SCHEMA_PROPOSAL.md](./AUTH_SCHEMA_PROPOSAL.md)).

