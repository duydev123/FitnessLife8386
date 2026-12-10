# 08 — Security & RBAC Audit (Hoang Module)

## 1. Role-Based Access Control & Branch Isolation
| Endpoint | Allowed Roles | Branch Isolation |
|---|---|---|
| `GET /api/v1/branches` | Any authenticated role | Branch-scoped roles (`kiosk`, `front_desk`, `personal_trainer`, `branch_manager`) restricted to `req.user.branchId`; `headquarters`/`member` see all. |
| `GET /api/v1/branches/:branchId` | Any authenticated role | `requireBranchScope('branchId')` rejects cross-branch access with `403 BRANCH_ACCESS_DENIED`. |
| `POST /api/v1/checkin` | `kiosk`, `front_desk`, `branch_manager` | `requireBranchScope('branchId')` + defaults `branchId` to `req.user.branchId`. |
| `POST /api/v1/checkin/checkout` | `kiosk`, `front_desk`, `branch_manager` | `requireBranchScope('branchId')`. |
| `GET /api/v1/checkin/occupancy/:branchId` | `kiosk`, `front_desk`, `branch_manager`, `headquarters` | Route-level `requireRole` + `requireBranchScope('branchId')` blocks `member` and cross-branch reads. |
| `GET /api/v1/checkin/history` | `kiosk`, `front_desk`, `branch_manager`, `headquarters` | Branch-scoped roles forced to `req.user.branchId` in service; `headquarters` can query any/all branches. |
| `GET /api/v1/reports/checkins/monthly` | `branch_manager`, `headquarters` | `branch_manager` forced to `req.user.branchId`. |
| `GET /api/v1/reports/revenue/monthly` | `branch_manager`, `headquarters` | `branch_manager` forced to `req.user.branchId`. |
| `GET /api/v1/reports/branches/:branchId/overview` | `branch_manager`, `headquarters` | `requireBranchScope('branchId')`. |
| `GET /api/v1/reports/hq/overview` | `headquarters` | Cross-branch executive access only. |
| `POST /api/v1/reports/refresh` | `headquarters` | Catches PostgreSQL `42501` cleanly as `403 MV_REFRESH_FORBIDDEN`. |

## 2. Database & Query Hardening
- All SQL queries in `branches.repository.ts`, `checkin.repository.ts`, and `reports.repository.ts` use `$1, $2, ...` positional parameters (no string interpolation of user input).
- Check-in & check-out mutations execute exclusively via `SECURITY DEFINER` procedures (`sp_checkin`, `sp_checkout`) with `pg_advisory_xact_lock` serialization.
- No credentials or secrets added to source files or tests.

