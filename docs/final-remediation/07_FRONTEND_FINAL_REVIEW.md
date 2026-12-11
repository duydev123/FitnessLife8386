# 07 — FRONTEND FINAL REVIEW

- **Lint (`oxlint`)**: `0` warnings, `0` errors trên `117` files.
- **Typecheck (`tsc -b --noEmit`) & Build (`vite build`)**: **PASS**.
- **Test Suites (`vitest run`)**: **8/8 files, 33/33 tests PASS**.
- **Sửa lỗi đã xác minh**:
  - `invoices.api.ts`: đổi `PATCH` → `POST` cho `/invoices/:id/cancel`.
  - `MemberCarePage.tsx` & `Chart.tsx`: sửa triệt để duplicate React key (`HV0001` và `0`, `1`).
  - `HqCatalogPage.tsx` & `HqHrTransfersPage.tsx`: bỏ dấu `+ ` lặp trên nút tạo mới.
  - `roles.ts` & `Breadcrumb.tsx`: Việt hóa `ROLE_LABELS` và bổ sung `memberships`.
  - `router.tsx`: gỡ 2 route placeholder `ScaffoldPage`.
  - `DashboardLayout.tsx`, `HqOverviewPage.tsx`, `MemberCarePage.tsx`: chống tràn ngang ở `320×568`.
  - `MemberPaymentResultPage.tsx`: dùng `.toUpperCase().includes('PT')`.

