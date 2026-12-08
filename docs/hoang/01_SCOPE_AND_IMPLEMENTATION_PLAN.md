# 01 — Scope & Implementation Plan (Hoang Module)

## 1. Assigned Scope
Per `docs/team-handoff/04_HOANG_ASSIGNMENT.md` and `docs/architecture.md`:
- **Database**:
  - Step 5 Physical Optimization (`database/step5_optimization/*`): indexes, `CHECK_IN` range partitioning, materialized views (`mv_thong_ke_checkin_thang`, `mv_doanh_thu_thang_chinhanh`), partition maintenance.
  - Step 6 Performance Benchmarking (`database/step6_benchmark/*`): S0–S3 benchmark evidence.
  - Step 7 Check-in & Security Hardening (`database/step7_branch_checkin.sql`, `database/step7_security_hardening.sql`): `sp_checkin`, `sp_checkout`, `CHECK_IN_ACTIVE`, `CHI_NHANH.SucChua`, least-privilege roles.
  - Unified Installation Script (`database/install.sql`): verified clean installation entrypoint; redundant `database/schema_final.sql` removed and documentation updated with `pg_dump --schema-only` for ERD export.
- **Backend (`server/`)**:
  - `checkin` module (`/api/v1/checkin`):
    - `POST /api/v1/checkin` — executes `sp_checkin` (`SECURITY DEFINER`)
    - `POST /api/v1/checkin/checkout` — executes `sp_checkout` (`SECURITY DEFINER`)
    - `GET /api/v1/checkin/occupancy/:branchId` — real-time occupancy vs `CHI_NHANH.SucChua` from `CHECK_IN_ACTIVE` + recent active sessions
    - `GET /api/v1/checkin/history` — paginated check-in history with partition pruning (`ThoiGianVao` range) and branch/member filters
  - `reports` module (`/api/v1/reports`):
    - `GET /api/v1/reports/checkins/monthly` — queries `mv_thong_ke_checkin_thang` (scoped by branch for `branch_manager`, cross-branch for `headquarters`)
    - `GET /api/v1/reports/revenue/monthly` — queries `mv_doanh_thu_thang_chinhanh`
    - `GET /api/v1/reports/branches/:branchId/overview` — real KPIs, active occupancy, active check-in stream, revenue/check-in trends, and tier distribution for Branch Overview
    - `GET /api/v1/reports/hq/overview` — system-wide KPIs, branch leaderboard, channel revenue mix, and monthly trends for HQ Overview
    - `POST /api/v1/reports/refresh` — HQ-only endpoint to refresh reporting materialized views (`CONCURRENTLY` when permitted, with clear error handling if runtime role lacks MV ownership)
  - `branches` module (`/api/v1/branches` read endpoints):
    - `GET /api/v1/branches` — list branches (filtered to assigned branch for branch-scoped roles; all branches for `headquarters`/`member`)
    - `GET /api/v1/branches/:branchId` — branch detail + capacity/occupancy summary
- **Frontend (`client/`)**:
  - `KioskCheckinPage` (`/kiosk`) — matches `design/stitch/kiosk/kiosk-checkin/`
  - `FrontDeskCheckinPage` (`/front-desk/checkin`) — shares `/api/v1/checkin` per `UIDEC-08`
  - `BranchOverviewPage` (`/branch-manager`) — matches `design/stitch/branch-manager/branch-overview/`
  - `HqOverviewPage` (`/hq`) — matches `design/stitch/headquarters/hq-overview/`

## 2. Out-of-Scope & External Dependencies
- **Auth Module (`server/src/modules/auth/auth.service.ts`)**: `login()` is currently a Phase 1 `501 NOT_IMPLEMENTED` scaffold owned by the Auth assignee. Integration tests use `authService.issueToken(user)` to sign valid JWTs, and frontend E2E tests / dev sessions use issued bearer tokens. This dependency does not block Hoàng's API or UI implementation, and is documented in `10_FINAL_HANDOFF.md`.
- **Other Members' Modules**: `members`, `memberships`, `invoices`, `inventory`, `pt` routes remain untouched (`notImplementedHandler` scaffolds).

## 3. Execution Phases
1. Database installation cleanup & documentation (`docs/audit/DATABASE_INSTALLATION_ORDER.md`, `database/readme.md`, remove `database/schema_final.sql`).
2. Backend implementation (`checkin`, `reports`, `branches` read endpoints) + unit, PostgreSQL integration, and concurrency tests + `EXPLAIN (ANALYZE, BUFFERS)` verification.
3. Frontend implementation (API clients, shared UI integration, 4 Stitch-matched pages, Vitest tests).
4. Independent Final Review + full `typecheck`, `lint`, `test`, `build` verification + `docs/hoang/01..10` deliverables.

