# 05 — BACKEND AUDIT REPORT

Phạm vi: Toàn bộ `server/src/` trên nhánh `integration/final-system-review` (`4faa7c3`).

## 1. Kết quả Quality Gates & Tests
- `npm run lint` (`oxlint src`): **PASS** (`0` warnings, `0` errors trên `96` files).
- `npm run typecheck` (`tsc --noEmit`): **PASS**.
- `npm run build` (`tsc`): **PASS**.
- `npm test` (`tsx --test tests/**/*.test.ts` chạy với `fitnesslife_dev`): **23/26 PASS, 3 FAIL**:
  - `Backend Foundation Tests`: **11/11 PASS**
  - `Hoang Module`: **7/7 PASS**
  - `Hoang Remediation Security`: **3/3 PASS**
  - `Headquarters (hq.test.ts)`: **2/5 PASS, 3 FAIL** (`Screen 1`: `500` vì `sp_hq_lam_moi_bao_cao_mv` chưa có trên `fitnesslife_dev`; `Screen 2 & 3`: `403` vì `hqPool` fallback về `app_runtime_user`).

## 2. Phát hiện theo Module
1. **`invoices` (`F-INT-02`, High)**: `invoices.controller.ts:36` gọi `invoicesService.cancelInvoice` (DML thô trên `HOA_DON`/`TON_KHO`, chỉ tính `revokedAnnualSpend`/`revokedPoints` trong JS trả JSON mà không trừ trong DB) thay vì gọi `invoicesRepository.cancelInvoice` (`CALL public.sp_huy_hoa_don`).
2. **`inventory` (`F-INT-03`, High)**: `inventory.controller.ts:44,57` gọi `inventoryService` (DML thô, `reviewTransferRequest` lock `TON_KHO` không theo thứ tự `productId` dễ deadlock, và `reviewTransfer` gán `branchId = req.body.branchId ?? req.user?.branchId ?? ''` làm `HEADQUARTERS` bị `403 TRANSFER_ACCESS_DENIED`) thay vì gọi `inventoryRepository` (`sp_tao_phieu_chuyen_kho`, `sp_xuat_phieu_chuyen_kho`, `sp_nhan_phieu_chuyen_kho`, `sp_huy_phieu_chuyen_kho`).
3. **`pt` (`F-INT-04`, High & `F-INT-14`, Medium)**: `POST /api/v1/pt/appointments` cho phép `ROLES.MEMBER` đặt hộ người khác (thiếu kiểm tra `body.memberId === user.memberId`); `DELETE /pt/schedules/:scheduleId` và `GET /pt/stats` thiếu kiểm tra `branchId` cho `BRANCH_MANAGER`; `updateAppointmentStatus` và `LICH_LAM_VIEC_PT` dùng DML thô.
4. **`hq` (`F-INT-07`, High)**: `database.ts:30-60` fallback `hqPool = dbPool` khi thiếu `HQ_DATABASE_URL` / `HQ_PG*`, dẫn đến `42501`/`403` trên `sp_hq_*` (vì `sp_hq_*` chỉ cấp cho `fitnesslife_hq`). Điểm tốt: `hq.repository.ts` đã chuyển toàn bộ xóa/refresh sang `sp_hq_*`.
5. **`branches` (`F-INT-15`, Medium)**: `GET /api/v1/branches/operations/trainers/:staffId/history` thiếu kiểm tra `branchId` scope.
6. **`member-portal` (`F-INT-12`, Medium)**: `checkoutIdempotencyCache` lưu RAM (mất khi restart/scale) và nhánh có `idempotencyKey` quên truyền `paymentMode: getPaymentMode()`.
7. **`auth` (`F-INT-16`, Medium & `F-INT-17`, Low)**: `createAndLinkMemberProfile` tách 2 transaction (`dbPool` insert `HOI_VIEN`, `authPool` gọi `sp_auth_lien_ket_hoi_vien`); `POST /auth/logout` không có `requireAuth` hoặc rate limit.
8. **`memberships` (`F-INT-18`, Low)**: `GET /api/v1/memberships/subscriptions` trả `501` (`notImplementedHandler`).
9. **Unbounded queries (`F-INT-19`, Medium)**: `invoicesService.listBranchInvoices`, `dashboardService` (`checkInsToday`), `memberCareService.getCareLists` chưa có `LIMIT`/`OFFSET` phân trang.

## 3. Ranking Policy (`HANG_HOI_VIEN`)
- **15/15** truy vấn `JOIN HANG_HOI_VIEN` trên toàn `server/src/` đều đã dùng `LEFT JOIN` và xử lý `NULL` (`UNRANKED`). Không còn ngưỡng hardcode.

