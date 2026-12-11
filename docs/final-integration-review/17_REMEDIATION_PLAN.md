# 17 — REMEDIATION PLAN (THEO THỨ TỰ PHỤ THUỘC)

## P0 — Blockers (Phải sửa trước khi Release / Merge hoàn tất)
1. **Database & HQ Environment (`F-INT-07`)**:
   - Chạy `database/step12_hq_procedures.sql` lên `fitnesslife_dev`.
   - Tạo login role `hq_runtime_user` được cấp `fitnesslife_hq` trong PostgreSQL và cấu hình `HQ_DATABASE_URL` trong `server/.env`.
   - Kiểm tra lại `cd server && npm test` để `hq.test.ts` đạt `5/5 PASS` (`26/26` toàn server).
2. **Branch Manager Invoice Cancellation (`F-INT-01` + `F-INT-02`)**:
   - Đổi `client/src/features/invoices/invoices.api.ts:19` từ `patch` sang `post` để khớp `POST /api/v1/invoices/:id/cancel`.
   - Sửa `server/src/modules/invoices/invoices.controller.ts:36` gọi `invoicesRepository.cancelInvoice` (`sp_huy_hoa_don`) thay vì `invoicesService.cancelInvoice` để thu hồi chi tiêu, điểm, hạng, gói tập và tồn kho đồng bộ trong DB.
3. **Inventory Stored Procedures & HQ Access (`F-INT-03`)**:
   - Chuyển `inventory.controller.ts` sang dùng `inventoryRepository` (`sp_tao/xuat/nhan/huy_phieu_chuyen_kho`) và cho phép `HEADQUARTERS` duyệt chuyển kho không bị `403`.
4. **Security IDOR Fixes (`F-INT-04`, `F-INT-14`, `F-INT-15`)**:
   - Ép `memberId = user.memberId` cho `ROLES.MEMBER` tại `POST /api/v1/pt/appointments`.
   - Thêm kiểm tra `branchId` cho `BRANCH_MANAGER` tại `DELETE /pt/schedules/:scheduleId`, `GET /pt/stats`, và `GET /branches/operations/trainers/:staffId/history`.

## P1 — High / Medium UI & Stability Fixes
5. **React Duplicate Keys & Logout TypeError (`F-INT-05`, `F-INT-06`, `F-INT-08`)**:
   - Sửa key duy nhất tại `MemberCarePage.tsx:304` và `TrainerRatingsPage.tsx`.
   - Sửa lỗi `toLowerCase()` trên `undefined` khi nhấn `Đăng xuất`.
6. **Responsive `320px` & HQ Button Copy (`F-INT-11`, `F-INT-13`, `F-INT-20`)**:
   - Sửa tràn ngang `320×568` trên `HqOverviewPage.tsx`, `MemberCarePage.tsx`, `Header.tsx`.
   - Bỏ `+ ` thừa trước `<Plus />` ở `HqCatalogPage.tsx` & `HqHrTransfersPage.tsx`; Việt hóa `ROLE_LABELS` (`roles.ts`) và bổ sung `'memberships'` vào `Breadcrumb.tsx`.
7. **Scaffold Routes & Design Tokens (`F-INT-09`, `F-INT-10`, `F-INT-12`, `F-INT-19`, `F-INT-22`)**:
   - Gỡ hoặc hoàn thiện `/front-desk/checkin` và `/branch-manager/staff`.
   - Đồng bộ `tokens.css` ↔ `DESIGN_SYSTEM.md`; bổ sung `paymentMode` ở nhánh `idempotencyKey` trong `member-portal.service.ts`; thêm `LIMIT`/pagination cho danh sách chưa giới hạn.

