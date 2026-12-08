# 04 — Frontend Implementation Report (Hoang Module)

## 1. API Client Layer
- `client/src/services/checkinApi.ts` — Typed client for `/branches`, `/checkin`, `/checkin/checkout`, `/checkin/occupancy/:branchId`, and `/checkin/history`.
- `client/src/services/reportsApi.ts` — Typed client for `/reports/branches/:branchId/overview`, `/reports/hq/overview`, and `/reports/refresh`.

## 2. Pages Implemented & Wired into `client/src/app/router.tsx`
All pages reuse shared UI primitives (`Card`, `Button`, `Badge`, `Chart`, `DataTable`, `FormField`, `TextInput`, `LoadingState`, `EmptyState`, `ErrorState`) and CSS design tokens (`--fl-*`), with zero hardcoded mock data:

1. **`KioskCheckinPage` (`/kiosk`)** — `client/src/pages/kiosk/KioskCheckinPage.tsx`
   - Matches `design/stitch/kiosk/kiosk-checkin/SCREEN_SPEC.md` (`Check-in / Check-out`, waiting state `Đang chờ nhận diện hội viên`, member card & error feedback, live `CHECK_IN_ACTIVE` feed & occupancy badge).
2. **`FrontDeskCheckinPage` (`/front-desk/checkin`)** — `client/src/pages/front-desk/FrontDeskCheckinPage.tsx`
   - Shares `/api/v1/checkin` per `UIDEC-08`, adds member ID filter, `Đang tập` toggle, and one-click row `Check-out`.
3. **`BranchOverviewPage` (`/branch-manager`)** — `client/src/pages/branch-manager/BranchOverviewPage.tsx`
   - Matches `design/stitch/branch-manager/branch-overview/SCREEN_SPEC.md` (`Tổng quan chi nhánh`, KPIs, monthly revenue/check-in charts, active check-in table).
4. **`HqOverviewPage` (`/hq`)** — `client/src/pages/headquarters/HqOverviewPage.tsx`
   - Matches `design/stitch/headquarters/hq-overview/SCREEN_SPEC.md` (`Tổng quan toàn hệ thống`, system KPIs, `Làm mới Materialized Views` action calling `POST /api/v1/reports/refresh`, branch revenue chart, and ranked branch leaderboard).

