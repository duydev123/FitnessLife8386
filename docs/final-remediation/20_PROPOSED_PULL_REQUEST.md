# 20 — PROPOSED PULL REQUEST

## Title
`fix(integration): finalize system-wide business flows and resolve integration issues`

## Base & Compare
- **Base**: `main` (`4faa7c3`)
- **Compare**: `integration/final-system-review`

## Summary
- **Persistent Checkout Idempotency (`F-INT-12` / `step13_checkout_idempotency.sql`)**: Tạo bảng `public.CHECKOUT_IDEMPOTENCY` (PK `(MaHoiVien, IdempotencyKey)`, `PayloadFingerprint` SHA-256, `ExpiresAt` 24h, least-privilege `fitnesslife_app`); xử lý đồng bộ bằng `pg_advisory_xact_lock` trong `withTransaction`, bỏ hoàn toàn RAM cache.
- **Database & HQ Least-Privilege (`F-INT-07`)**: Áp dụng `step12_hq_procedures.sql` lên `fitnesslife_dev`, cấu hình `hq_runtime_user` (`fitnesslife_hq`), sửa `hqPool` fail-closed và kiểm chứng cài mới `database/install.sql` (`16/16`) trên `fitnesslife_final_audit`.
- **Financial & Inventory Integrity (`F-INT-01`, `F-INT-02`, `F-INT-03`)**: Đồng bộ `POST /api/v1/invoices/:id/cancel`; hủy hóa đơn qua `sp_huy_hoa_don`; chuyển kho qua `sp_tao/xuat/nhan/huy_phieu_chuyen_kho`, sửa lỗi `FOR UPDATE` trên bảng chỉ cấp `SELECT` và dùng `staffId` cho FK `MaNhanVien`.
- **Security, Scope & Canonical Types (`F-INT-04`, `F-INT-14`..`F-INT-22`, TASK 2–3)**: Vá IDOR PT/Branch; compensating delete ở `createAndLinkMemberProfile`; rate-limit `/auth/logout`; triển khai `GET /memberships/subscriptions`; dọn dead labels/permissions cho 2 route ngoài phạm vi (`UIDEC-06`/`UIDEC-08`); chuẩn hóa `CANONICAL_SERVICE_CATEGORIES` & `isPtPackageType()`.

## Test Evidence
- `client/`: `oxlint` (0 warnings), `tsc -b --noEmit`, `vitest run` (**33/33 PASS**), `vite build` (**PASS**).
- `server/`: `oxlint src` (0 warnings), `tsc --noEmit`, `tsc` (**PASS**), `npm test` (**33/33 PASS** — gồm `TASK 1 (F-INT-12)` persistent idempotency, `hq.test.ts` **5/5**, `integration_remediation.test.ts` **7/7**).
- Live Cross-module Flows 1–7: **7/7 PASS** trên `127.0.0.1:4000` + `fitnesslife_dev`.
- Database Fresh Install (`install.sql` 16/16 trên `fitnesslife_final_audit`): **PASS**.
- Independent Final Review: **APPROVE** (`docs/final-remediation/21_FINAL_ACCEPTANCE_REPORT.md`).

