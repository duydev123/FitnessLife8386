# 03 — Backend Implementation Report (Hoang Module)

## 1. Architecture & Modules Implemented
All Backend modules follow the Modular Monolith pattern (`routes`, `controller`, `service`, `repository`, `schema`, `types`) in `server/src/modules/`:

1. **Branches Read Endpoints (`server/src/modules/branches/`)**
   - `GET /api/v1/branches` — Lists branches; automatically scoped to `req.user.branchId` for branch-scoped roles (`kiosk`, `front_desk`, `personal_trainer`, `branch_manager`) and cross-branch for `headquarters`/`member`.
   - `GET /api/v1/branches/:branchId` — Returns branch metadata, `SucChua`, live `activeCheckins` from `CHECK_IN_ACTIVE`, and `occupancyRate`.

2. **Check-in & Occupancy (`server/src/modules/checkin/`)**
   - `POST /api/v1/checkin` — Calls `CALL public.sp_checkin($1, $2, $3, $4, $5::timestamp, NULL, NULL, NULL, NULL)` (`SECURITY DEFINER`), maps database business codes (`MEMBER_NOT_FOUND`, `BRANCH_NOT_FOUND` → `404`; `ALREADY_CHECKED_IN`, `BRANCH_FULL` → `409`; `BRANCH_INACTIVE`, `OUTSIDE_OPENING_HOURS`, `NO_ELIGIBLE_MEMBERSHIP` → `422`), and returns the checked-in member snapshot + updated branch occupancy.
   - `POST /api/v1/checkin/checkout` — Calls `CALL public.sp_checkout($1, $2::timestamp, NULL, NULL, NULL, NULL)` and maps `NO_ACTIVE_SESSION` → `404`, `INVALID_CHECKOUT_TIME` → `422`.
   - `GET /api/v1/checkin/occupancy/:branchId` — Reads `CHI_NHANH.SucChua` and live active sessions from `CHECK_IN_ACTIVE` joined with `HOI_VIEN` and `HANG_HOI_VIEN`.
   - `GET /api/v1/checkin/history` — Paginated check-in history supporting `from`/`to` range predicates on `ci.ThoiGianVao` for `CHECK_IN` partition pruning, `activeOnly`, `maHoiVien`, and strict branch scoping.

3. **Reporting & Materialized Views (`server/src/modules/reports/`)**
   - `GET /api/v1/reports/checkins/monthly` — Queries `mv_thong_ke_checkin_thang` with `Thang` range and `MaChiNhanh` filters.
   - `GET /api/v1/reports/revenue/monthly` — Queries `mv_doanh_thu_thang_chinhanh` with `Thang`, `MaChiNhanh`, and `KenhLap` filters.
   - `GET /api/v1/reports/branches/:branchId/overview` — Consolidated branch KPIs, active sessions, 6-month trends, channel split, and low-stock count (`TON_KHO.SoLuongTon <= TON_KHO.NguongCanhBao`).
   - `GET /api/v1/reports/hq/overview` — Cross-branch leaderboard, system capacity, 6-month trends, and channel revenue mix (`HEADQUARTERS` only).
   - `POST /api/v1/reports/refresh` — Executes `REFRESH MATERIALIZED VIEW CONCURRENTLY` on both reporting MVs (`HEADQUARTERS` only); catches PostgreSQL `42501` (`insufficient_privilege`) cleanly as `403 MV_REFRESH_FORBIDDEN`.

## 2. Security & Quality Controls
- 100% parameterized SQL (`$1, $2, ...`), Zod request validation (`validateRequest`), JWT verification (`requireAuth`), RBAC (`requireRole`), and branch isolation (`requireBranchScope`).
- Other members' modules (`members`, `memberships`, `invoices`, `inventory`, `pt`, `auth`) remain untouched.

