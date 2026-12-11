# 15 — CONSOLIDATED FINDINGS REGISTER

Tổng hợp toàn bộ **22 findings** phát hiện trong đợt kiểm tra tích hợp toàn hệ thống trên `integration/final-system-review` (`4faa7c3`):

---

### `F-INT-01` — HTTP Method Mismatch khi Hủy hóa đơn Branch Manager (`PATCH` vs `POST`)
- **Severity**: **Critical** | **Module**: Branch Manager Invoices (`client` + `server`)
- **File & Line**: `client/src/features/invoices/invoices.api.ts:18-20` vs `server/src/modules/invoices/invoices.routes.ts:33-38`
- **Requirement / BR**: Hủy hóa đơn tại chi nhánh (QT hủy hóa đơn).
- **Steps to reproduce**: Đăng nhập `manager@example.com` → `/branch-manager/invoices` → mở chi tiết `HD_H9WMJLFA23` → nhấn Hủy hóa đơn và xác nhận.
- **Expected result**: Gửi request hủy thành công (`200 OK`).
- **Actual result**: `PATCH /api/v1/invoices/HD_H9WMJLFA23/cancel` trả **`404 Not Found`**.
- **Evidence**: Browser E2E audit (`53201d71`): HTTP 404 + console error.
- **Root cause**: Frontend gọi `apiClient.patch(...)`, backend chỉ đăng ký `invoicesRouter.post('/:id/cancel', ...)`.
- **Proposed fix**: Đổi `invoicesApi.cancel` sang `apiClient.post(...)` (hoặc hỗ trợ cả `POST` đúng chuẩn REST action).
- **Regression test**: Cập nhật `branch-manager-features.test.tsx` + E2E hủy hóa đơn thật trên trình duyệt.
- **Impact**: Chặn hoàn toàn chức năng hủy hóa đơn trên UI Branch Manager.

---

### `F-INT-02` — `invoicesService.cancelInvoice` bỏ qua `sp_huy_hoa_don`, không thu hồi điểm/chi tiêu/gói tập trong DB
- **Severity**: **High** | **Module**: Invoices (`server`)
- **File & Line**: `server/src/modules/invoices/invoices.controller.ts:4,36`, `invoices.service.ts:107-168` vs `invoices.repository.ts:332-338`
- **Requirement / BR**: Hủy hóa đơn phải thu hồi chi tiêu năm, điểm tích lũy, xét lại hạng, hủy gói và hoàn kho qua `sp_huy_hoa_don`.
- **Steps to reproduce**: Gọi `POST /api/v1/invoices/:id/cancel`.
- **Expected result**: Gọi `CALL public.sp_huy_hoa_don($1, $2, $3)`.
- **Actual result**: Controller gọi `invoicesService.cancelInvoice` chạy DML thô (`UPDATE HOA_DON`, `INSERT TON_KHO`), chỉ tính `revokedAnnualSpend`/`revokedPoints` trong JS trả JSON mà không cập nhật DB.
- **Evidence**: Backend audit (`37891ba6`) + kiểm tra code `invoices.controller.ts:36`.
- **Root cause**: Controller nối vào hàm service viết tay cũ thay vì `invoicesRepository.cancelInvoice` (`sp_huy_hoa_don`).
- **Proposed fix**: Chuyển `invoices.controller.ts` sang dùng `invoicesRepository.cancelInvoice` gọi `sp_huy_hoa_don`.
- **Regression test**: Integration test `POST /invoices/:id/cancel` kiểm tra DB `HOI_VIEN`, `DANG_KY_GOI`, `TON_KHO` sau hủy.
- **Impact**: Sai lệch nghiêm trọng dữ liệu doanh thu, điểm, hạng và gói tập giữa POS/Branch Manager và Member Portal/HQ.

---

### `F-INT-03` — `inventory` module bỏ qua `sp_*_phieu_chuyen_kho`, nguy cơ deadlock & chặn `HEADQUARTERS`
- **Severity**: **High** | **Module**: Inventory (`server`)
- **File & Line**: `server/src/modules/inventory/inventory.controller.ts:4,44,57`, `inventory.service.ts:76-203` vs `inventory.repository.ts:309-349`
- **Requirement / BR**: Quy trình chuyển kho 2 bước qua stored procedures (`sp_tao_phieu_chuyen_kho`, `sp_xuat_phieu_chuyen_kho`, `sp_nhan_phieu_chuyen_kho`, `sp_huy_phieu_chuyen_kho`).
- **Steps to reproduce**: Tạo hoặc duyệt phiếu chuyển kho qua `/api/v1/inventory/transfers*` (hoặc gọi với role `HEADQUARTERS` không truyền `branchId`).
- **Expected result**: Ủy quyền sang `sp_*_phieu_chuyen_kho`, lock `TON_KHO` theo thứ tự `MaSanPham`, hỗ trợ `HEADQUARTERS`.
- **Actual result**: `inventoryController` gọi `inventoryService` dùng DML thô; `reviewTransferRequest` lock `TON_KHO` không sort dễ deadlock; `HEADQUARTERS` không truyền `branchId` bị `403 TRANSFER_ACCESS_DENIED`.
- **Evidence**: Backend audit (`37891ba6`).
- **Root cause**: Controller gọi service DML thô thay vì `inventoryRepository`.
- **Proposed fix**: Chuyển sang `inventoryRepository` gọi các `sp_*_phieu_chuyen_kho` và cho phép `HEADQUARTERS` miễn `branchId` check.
- **Regression test**: Concurrency test duyệt chuyển kho song song + test role `HEADQUARTERS`.
- **Impact**: Branch Manager Inventory & HQ oversight.

---

### `F-INT-04` — IDOR tại `POST /api/v1/pt/appointments` cho `ROLES.MEMBER`
- **Severity**: **High** | **Module**: PT (`server`)
- **File & Line**: `server/src/modules/pt/pt.routes.ts:76-81`, `server/src/modules/pt/pt.service.ts:303-323`
- **Requirement / BR**: Bảo mật IDOR — hội viên chỉ được đặt lịch cho chính mình.
- **Steps to reproduce**: Hội viên A gửi `POST /api/v1/pt/appointments` với `memberId` của Hội viên B.
- **Expected result**: Từ chối `403 FORBIDDEN`.
- **Actual result**: `ptService.createAppointment` truyền thẳng `body.memberId` vào DB.
- **Evidence**: Backend audit (`37891ba6`).
- **Root cause**: Thiếu kiểm tra `body.memberId === (user.memberId ?? user.userId)` khi `user.role === ROLES.MEMBER`.
- **Proposed fix**: Ép `memberId = user.memberId ?? user.userId` hoặc trả `403` nếu khác với `ROLES.MEMBER`.
- **Regression test**: Security test `MEMBER` đặt lịch cho `memberId` khác → `403`.
- **Impact**: Ảnh hưởng trực tiếp dữ liệu buổi PT của hội viên khác.

---

### `F-INT-05` — Lỗi React Duplicate Key `HV0001` tại `MemberCarePage.tsx`
- **Severity**: **Critical** | **Module**: Branch Manager Member Care (`client`)
- **File & Line**: `client/src/pages/branch-manager/MemberCarePage.tsx:304`, `server/src/modules/member-care/member-care.service.ts:45-64`
- **Requirement / BR**: Hiển thị danh sách chăm sóc hội viên sạch lỗi console.
- **Steps to reproduce**: Mở `/branch-manager/member-care` với DB có hội viên (`HV0001`) sở hữu >= 2 gói sắp hết hạn.
- **Expected result**: Key duy nhất cho mỗi dòng bảng.
- **Actual result**: Console báo `Encountered two children with the same key, HV0001`.
- **Evidence**: Live browser E2E (`53201d71`).
- **Root cause**: `MemberCarePage.tsx:304` dùng `key={member.MaHoiVien}` trong khi API trả 1 dòng mỗi gói đăng ký.
- **Proposed fix**: Dùng composite key `${member.MaHoiVien}-${member.TenGoi}-${member.NgayKetThuc}-${idx}` hoặc trả `MaDangKy` từ API.
- **Regression test**: Vitest test với `HV0001` có 2 gói sắp hết hạn không phát sinh warning.
- **Impact**: Lỗi render React khi lọc/phân trang tại Branch Manager Member Care.

---

### `F-INT-06` — Lỗi React Duplicate Key `0`, `1` tại `TrainerRatingsPage.tsx`
- **Severity**: **High** | **Module**: Personal Trainer (`client`)
- **File & Line**: `client/src/features/trainer/ratings/TrainerRatingsPage.tsx`
- **Requirement / BR**: Hiển thị đánh giá HLV không lỗi console.
- **Steps to reproduce**: Đăng nhập `trainer@example.com` → `/trainer/sessions`.
- **Expected result**: Không có React key error.
- **Actual result**: Console báo `Encountered two children with the same key, 0` và `1` (2x).
- **Evidence**: Live browser E2E (`53201d71`).
- **Root cause**: Trùng key trong vòng lặp render biểu đồ/sao đánh giá hoặc danh sách phân bố điểm.
- **Proposed fix**: Chuẩn hóa key duy nhất (vd `star-${rating}` hoặc `rating-${item.id}`).
- **Regression test**: Component test cho `TrainerRatingsPage`.
- **Impact**: Giao diện Trainer Ratings.

---

### `F-INT-07` — `fitnesslife_dev` thiếu `step12_hq_procedures.sql` & `hqPool` fallback về `app_runtime_user`
- **Severity**: **High** | **Module**: Headquarters & Database (`database` + `server`)
- **File & Line**: `server/src/config/database.ts:30-60`, `database/step12_hq_procedures.sql:141-154`, `server/.env`
- **Requirement / BR**: Least-privilege `fitnesslife_hq` cho toàn bộ thao tác HQ và `hq.test.ts` 5/5 PASS.
- **Steps to reproduce**: Chạy `cd server && npm test` hoặc click `Làm mới` trên `/hq` / lưu `CN01` trên `/hq/catalog`.
- **Expected result**: `200 OK` và `5/5` `hq.test.ts` PASS.
- **Actual result**: `hq.test.ts` **3/5 FAIL** (`Screen 1`: `500` do `sp_hq_lam_moi_bao_cao_mv` không tồn tại trên `fitnesslife_dev`; `Screen 2–3`: `403` do `hqPool` fallback `app_runtime_user`). Live UI: `/hq` refresh `500`, `/hq/catalog` update `403`.
- **Evidence**: `task-3551`, `53201d71`, `pg_proc` & `pg_roles` query.
- **Root cause**: `fitnesslife_dev` được tạo trước PR #14 nên thiếu `step12`; PostgreSQL chưa tạo login role `hq_runtime_user` (`GRANT fitnesslife_hq`) và `server/.env` chưa đặt `HQ_DATABASE_URL`.
- **Proposed fix**: Chạy `step12_hq_procedures.sql` lên `fitnesslife_dev`, tạo `hq_runtime_user` (`NOLOGIN` role `fitnesslife_hq` cấp cho `hq_runtime_user`), cấu hình `HQ_DATABASE_URL` trong `server/.env`, và cân nhắc fail-closed ở `production` nếu thiếu `HQ_DATABASE_URL`.
- **Regression test**: `cd server && npm test` đạt `26/26 PASS`.
- **Impact**: Chặn toàn bộ thao tác ghi/refresh của module Headquarters trên môi trường dev.

---

### `F-INT-08` — Lỗi `TypeError: Cannot read properties of undefined (reading 'toLowerCase')` khi Đăng xuất
- **Severity**: **High** | **Module**: Authentication / Header (`client`)
- **File & Line**: Luồng logout trong `client/src/contexts/AuthContext.tsx` / `Header.tsx` / browser runtime
- **Requirement / BR**: Đăng xuất sạch sẽ không lỗi JS runtime.
- **Steps to reproduce**: Đăng nhập bất kỳ vai trò nào → nhấn `Đăng xuất`.
- **Expected result**: Chuyển về `/login`, 0 lỗi console.
- **Actual result**: Console ghi nhận `Uncaught (in promise) TypeError: Cannot read properties of undefined (reading 'toLowerCase')` (2x).
- **Evidence**: Live browser E2E (`53201d71`) trên tất cả vai trò.
- **Root cause**: Cần kiểm tra chính xác điểm gọi `.toLowerCase()` khi `user`/`role`/`identifier` chuyển sang `undefined` trong lúc unmount/redirect logout.
- **Proposed fix**: Kiểm tra null-safety (`?.toLowerCase()`) trước khi gọi `toLowerCase()` trong luồng auth/header/route guard.
- **Regression test**: Test E2E nhấn `Đăng xuất` kiểm tra `console.error` = 0.
- **Impact**: Tất cả 5 vai trò khi đăng xuất.

---

### `F-INT-09` — 2 Route Placeholder `ScaffoldPage` tiếng Anh vẫn còn gắn trên `router.tsx`
- **Severity**: **Medium** | **Module**: Front Desk & Branch Manager (`client`)
- **File & Line**: `client/src/app/router.tsx:81-91` (`/front-desk/checkin`), `108-118` (`/branch-manager/staff`)
- **Requirement / BR**: Không để placeholder pages hoặc dead routes trong sản phẩm hoàn chỉnh.
- **Steps to reproduce**: Truy cập trực tiếp `/front-desk/checkin` (role Front Desk) hoặc `/branch-manager/staff` (role Branch Manager).
- **Expected result**: Màn hình nghiệp vụ hoàn chỉnh hoặc điều hướng hợp lệ.
- **Actual result**: Hiển thị `Phase 1 Scaffold Placeholder` bằng tiếng Anh.
- **Evidence**: Frontend audit (`c27fb4e7`) + Live browser E2E (`53201d71`).
- **Root cause**: Chưa gỡ hoặc thay thế 2 route scaffold từ Phase 1.
- **Proposed fix**: Gỡ 2 route placeholder hoặc triển khai/chuyển hướng sang chức năng thực tế (`hq/hr-transfers` hoặc Kiosk/Checkin tương ứng).
- **Regression test**: Kiểm tra không còn `ScaffoldPage` được mount cho route hoạt động.
- **Impact**: Front Desk & Branch Manager.

---

### `F-INT-10` — Sai lệch Design Tokens & Font (`tokens.css` vs `DESIGN_SYSTEM.md`)
- **Severity**: **High** | **Module**: Shared UI (`client`)
- **File & Line**: `client/src/styles/tokens.css:3-66`, `client/index.html:10` vs `design/DESIGN_SYSTEM.md:7-23`
- **Requirement / BR**: Nhất quán hoàn toàn với Stitch Design System.
- **Steps to reproduce**: Đối chiếu `tokens.css` với `DESIGN_SYSTEM.md`.
- **Expected result**: `--fl-primary: #242424`, `--fl-bg-canvas: #FFFFFF`, `--fl-border: #E5E7EB`, font `Inter`, sidebar `240px`.
- **Actual result**: `tokens.css` dùng `#18181b`, `#f4f4f5`, `#dcdce0`, `Be Vietnam Pro`, `268px`, thiếu `--fl-chart-gray`.
- **Evidence**: Frontend & Stitch audit (`c27fb4e7`).
- **Root cause**: Chưa đồng bộ lại `tokens.css` sau khi `DESIGN_SYSTEM.md` được chốt.
- **Proposed fix**: Chuẩn hóa `tokens.css` theo `DESIGN_SYSTEM.md` (hoặc cập nhật tài liệu nếu thống nhất dùng bộ token mới).
- **Regression test**: Visual regression check sau đồng bộ.
- **Impact**: Toàn bộ giao diện Frontend.

---

### `F-INT-11` — Tràn ngang (Horizontal Overflow) ở màn hình `320×568` trên HQ Overview & BM Member Care
- **Severity**: **Medium** | **Module**: Responsive UI (`client`)
- **File & Line**: `client/src/pages/headquarters/HqOverviewPage.tsx`, `client/src/pages/branch-manager/MemberCarePage.tsx`, `client/src/components/layout/Header.tsx`
- **Requirement / BR**: Responsive đạt chuẩn từ `320px` đến `1920px`.
- **Steps to reproduce**: Mở `/hq` hoặc `/branch-manager/member-care` ở viewport `320×568`.
- **Expected result**: Không tràn ngang (`scrollWidth <= innerWidth`).
- **Actual result**: Tiêu đề trang và header pills (`CN01` + role dropdown) tràn ngang quá `320px`.
- **Evidence**: Live browser responsive check (`53201d71`).
- **Root cause**: Thiếu `min-w-0`, `flex-wrap` hoặc `truncate` ở Header/Page heading trên viewport siêu nhỏ `320px`.
- **Proposed fix**: Bổ sung `min-w-0 flex-wrap` cho header pills và `break-words` cho tiêu đề trang.
- **Regression test**: Browser test kiểm tra `scrollWidth <= clientWidth` tại `320×568`.
- **Impact**: Trải nghiệm mobile nhỏ `320px`.

---

### `F-INT-12` — Checkout Idempotency lưu RAM & thiếu `paymentMode` ở nhánh idempotent
- **Severity**: **Medium** | **Module**: Member Portal (`server`)
- **File & Line**: `server/src/modules/member-portal/member-portal.service.ts:8-11, 106-135`
- **Requirement / BR**: Idempotency tin cậy và nhất quán `paymentMode`.
- **Steps to reproduce**: Gửi `POST /member-portal/store/checkout` có `idempotencyKey`.
- **Expected result**: Truyền `paymentMode: getPaymentMode()` và bền vững qua restart.
- **Actual result**: Nhánh `idempotencyKey` (L112–119) bỏ sót `paymentMode`; cache nằm trong RAM `Map` không có eviction.
- **Evidence**: Backend audit (`37891ba6`).
- **Root cause**: Tối ưu tạm thời không sửa bảng `HOA_DON`.
- **Proposed fix**: Truyền `paymentMode` ở cả 2 nhánh, thêm dọn dẹp TTL hoặc lưu DB/Redis.
- **Regression test**: Unit test `checkout` với `idempotencyKey`.
- **Impact**: Member Store Checkout.

---

### `F-INT-13` — Trùng dấu `+ +` trên nút CTA của HQ Catalog & HQ HR Transfers
- **Severity**: **Low** | **Module**: Headquarters (`client`)
- **File & Line**: `client/src/pages/headquarters/HqCatalogPage.tsx:700-706,719-722`, `HqHrTransfersPage.tsx:517-519`
- **Requirement / BR**: UI chính xác, không lặp ký tự.
- **Steps to reproduce**: Mở `/hq/catalog` hoặc `/hq/hr-transfers`.
- **Expected result**: `+ Thêm chi nhánh`, `+ Thêm nhân viên`.
- **Actual result**: Hiển thị `+ + Thêm chi nhánh` / `+ + Thêm nhân viên`.
- **Evidence**: Live browser E2E (`53201d71`) + Frontend audit (`c27fb4e7`).
- **Root cause**: Render `<Plus />` icon cùng lúc với chuỗi `'+ Thêm...'`.
- **Proposed fix**: Bỏ ký tự `'+ '` khỏi label text khi đã có `<Plus />`.
- **Regression test**: Vitest check text button trên HQ pages.
- **Impact**: Thẩm mỹ UI HQ.

---

### `F-INT-14`..`F-INT-22` — Các phát hiện Medium/Low/Blocked còn lại
- **`F-INT-14` (Medium — Cross-branch IDOR PT)**: `DELETE /api/v1/pt/schedules/:scheduleId` & `GET /api/v1/pt/stats` (`pt.service.ts:188-197, 372-413`) thiếu kiểm tra `branchId` cho `BRANCH_MANAGER`; `updateAppointmentStatus` dùng DML thô.
- **`F-INT-15` (Medium — Cross-branch IDOR Branches)**: `GET /api/v1/branches/operations/trainers/:staffId/history` (`branches.routes.ts:82-87`) thiếu kiểm tra `staffId` thuộc `user.branchId`.
- **`F-INT-16` (Medium — Non-atomic profile link)**: `authRepository.createAndLinkMemberProfile` (`auth.repository.ts:208-241`) tách 2 transaction (`dbPool` + `authPool`).
- **`F-INT-17` (Low — Auth hardening)**: `POST /auth/logout` (`auth.routes.ts:54`) không có `requireAuth` và rate limit; `buckets` trong `authRateLimit`/`kioskRateLimit` chưa có periodic cleanup.
- **`F-INT-18` (Low — Unimplemented API)**: `GET /api/v1/memberships/subscriptions` (`memberships.routes.ts:84-88`) trả `501`.
- **`F-INT-19` (Medium — Unbounded queries)**: `invoicesService.listBranchInvoices`, `dashboardService` (`checkInsToday`), `memberCareService.getCareLists` thiếu `LIMIT`/`OFFSET`.
- **`F-INT-20` (Medium — Localization)**: `ROLE_LABELS` (`roles.ts:3-10`) dùng tiếng Anh; `Breadcrumb.tsx:4-31` thiếu `'memberships'`.
- **`F-INT-21` (Low — Dead config/route)**: `permissions.ts` không được import; `/hq/operations` trùng alias `/hq/hr-transfers`.
- **`F-INT-22` (Medium — Hardcoded colors)**: Các trang Member & Auth dùng nhiều mã màu hex trực tiếp thay vì `var(--fl-*)`; `MemberPaymentResultPage.tsx:85` so sánh `=== 'PT'` thay vì `isPtPackageType(...)`.
- **Blocked External Dependencies**: Google OAuth (`GOOGLE_CLIENT_ID` unset → `503`), SMTP (`SMTP_HOST` unset → `emailServiceConfigured: false`), Camera phần cứng Kiosk.

