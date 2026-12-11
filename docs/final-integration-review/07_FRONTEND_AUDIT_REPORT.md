# 07 — FRONTEND AUDIT REPORT

Phạm vi: Toàn bộ `client/src/` trên nhánh `integration/final-system-review` (`4faa7c3`).

## 1. Kết quả Quality Gates
- `npm run lint` (`oxlint`): **PASS** (`0` warnings, `0` errors trên `117` files).
- `npm run typecheck` (`tsc -b --noEmit`): **PASS**.
- `npm test` (`vitest run`): **PASS** — **8/8 files, 33/33 tests PASS**.
- `npm run build` (`tsc -b && vite build`): **PASS**.

## 2. Phát hiện UI & Code Frontend
1. **`F-INT-01` (Critical)**: `client/src/features/invoices/invoices.api.ts:18-20` gọi `PATCH /invoices/:id/cancel`, lệch với `POST /api/v1/invoices/:id/cancel` → **404 Not Found** khi nhấn Hủy hóa đơn trong `BranchInvoicesPage.tsx`.
2. **`F-INT-05` (Critical/High)**: `client/src/pages/branch-manager/MemberCarePage.tsx:304` dùng `key={member.MaHoiVien}` trong khi API `getCareLists` trả 1 dòng mỗi gói sắp hết hạn → lỗi React duplicate key `HV0001`.
3. **`F-INT-06` (High)**: `client/src/features/trainer/ratings/TrainerRatingsPage.tsx` phát sinh lỗi React duplicate key `0` và `1` trên trình duyệt khi render thống kê/đánh giá.
4. **`F-INT-08` (High)**: Nhấn nút `Đăng xuất` ở mọi vai trò gây `Uncaught (in promise) TypeError: Cannot read properties of undefined (reading 'toLowerCase')` (2x) trong console.
5. **`F-INT-09` (Medium)**: Còn 2 route placeholder `ScaffoldPage` với nội dung tiếng Anh chưa triển khai: `/front-desk/checkin` (`router.tsx:81-91`) và `/branch-manager/staff` (`router.tsx:108-118`).
6. **`F-INT-13` (Low)**: Nút CTA tạo mới trong `HqCatalogPage.tsx:700-706,719-722` và `HqHrTransfersPage.tsx:517-519` hiển thị trùng dấu cộng `+ + Thêm chi nhánh` / `+ + Thêm nhân viên`.
7. **`F-INT-20` (Medium)**: `ROLE_LABELS` trong `client/src/config/roles.ts:3-10` dùng tiếng Anh (hiển thị dưới footer Sidebar), và `Breadcrumb.tsx:4-31` thiếu nhãn tiếng Việt cho `'memberships'` (`Cổng hội viên > memberships`).
8. **`F-INT-21` (Low)**: `client/src/config/permissions.ts` không được sử dụng trong `router.tsx`; `/hq/operations` là route alias trùng với `/hq/hr-transfers`.

