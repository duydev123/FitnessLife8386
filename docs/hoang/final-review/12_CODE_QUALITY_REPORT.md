# 12 — Code Quality & Architecture Report

## Quality Gates thực tế
- **Server (`server/`)**:
  - `npm run lint` (`oxlint src`): **0 warnings, 0 errors** (89 files).
  - `npm run typecheck` (`tsc --noEmit`): **PASS**.
  - `npm test`: **18/18 tests PASS** (bao gồm `Live PostgreSQL integration check`).
  - `npm run build` (`tsc`): **PASS**.
- **Client (`client/`)**:
  - `npm run lint` (`oxlint`): **0 warnings, 0 errors** (104 files).
  - `npm run typecheck` (`tsc -b --noEmit`): **PASS**.
  - `npm test` (`vitest run`): **5/5 files, 18/18 tests PASS**.
  - `npm run build` (`tsc -b && vite build`): **PASS** (1671 modules).

## Đánh giá kiến trúc & code quality
- **Backend**: Tách lớp rõ ràng `routes` → `controller` → `service` → `repository` → `schema` → `types`; quản lý pool tách biệt `dbPool` / `authPool`.
- **Frontend**: Tái sử dụng `DashboardLayout`, `Sidebar`, `Header`, `KioskLayout`, design tokens Stitch và `apiClient`.
- **Điểm cần cải thiện**:
  - `F-REV-07`: `checkoutIdempotencyCache` lưu in-memory (`Map` 120s), nên lưu bền vững hoặc DB nếu chạy đa instance.
  - `F-REV-09`: Lỗi JS `TypeError: Cannot read properties of undefined (reading 'toLowerCase')` trên console khi logout / thoát Kiosk về `/login`.
  - `F-REV-10`: `error.middleware.ts` chưa map mã lỗi `P0001` từ `RAISE EXCEPTION` PostgreSQL và trả `err.constraint` ở `details`.

