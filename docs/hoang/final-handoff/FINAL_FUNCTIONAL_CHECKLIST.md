# FINAL FUNCTIONAL CHECKLIST — HOÀNG MODULE (`feat/hoang-module`)

- **Branch**: `feat/hoang-module` (HEAD `e809b10` + unstaged PT Reschedule UI completion in `client/src/pages/member/MemberPtBookingPage.tsx` & `client/tests/hoang_memberships.test.tsx`)
- **Baseline**: `origin/main` (`1556beb`, merged PR #11)
- **Database**: `fitnesslife_dev` (PostgreSQL 16, `127.0.0.1:5434`)

## 1. Module A — Trang chung & Kiosk

| ID | Chức năng | Trạng thái | Bằng chứng triển khai |
|---|---|---|---|
| A01 | Đăng nhập (`email`/`username` + mật khẩu) | **PASS** | `LoginPage.tsx`, `POST /api/v1/auth/login`, `server/tests/hoang_auth_kiosk_member.test.ts` |
| A02 | Đăng ký hội viên (chỉ role Hội viên, kiểm tra email trùng) | **PASS** | `LoginPage.tsx`, `POST /api/v1/auth/register` |
| A03 | Xác thực email & gửi lại mã | **PASS (API/UI)** / **BLOCKED (SMTP ngoài)** | `VerifyEmailPage.tsx`, `POST /api/v1/auth/verify-email`, `emailServiceConfigured` flag |
| A04 | Đăng nhập Google OAuth | **PASS (Guard)** / **BLOCKED (Credentials)** | Trả `503 OAUTH_NOT_CONFIGURED` khi thiếu `GOOGLE_CLIENT_ID` |
| A05 | Quên mật khẩu | **PASS (API/UI)** / **BLOCKED (SMTP ngoài)** | `ForgotPasswordPage.tsx`, `POST /api/v1/auth/forgot-password` |
| A06 | Đặt lại mật khẩu | **PASS** | `ResetPasswordPage.tsx`, `POST /api/v1/auth/reset-password` |
| A07 | Hoàn thiện hồ sơ hội viên | **PASS** | `CompleteProfilePage.tsx`, `POST /api/v1/auth/complete-profile` |
| A08 | Session management (`PHIEN_DANG_NHAP`) | **PASS** | `auth.repository.ts`, `authRateLimiters` (429) |
| A09 | Refresh token | **PASS** | `POST /api/v1/auth/refresh` |
| A10 | Đăng xuất & thu hồi phiên | **PASS** | `POST /api/v1/auth/logout` |
| A11 | Phân quyền & điều hướng 5 vai trò + Kiosk | **PASS** | `router.tsx`, `ProtectedRoute`, `/unauthorized` (403), cross-module smoke test |
| A12 | Kiosk Check-in (`sp_checkin`) | **PASS** | `KioskCheckinPage.tsx`, `POST /api/v1/checkin` |
| A13 | Kiosk Check-out (`sp_checkout`) | **PASS** | `KioskCheckinPage.tsx`, `POST /api/v1/checkout` |
| A14 | Nhập mã hội viên | **PASS** | `KioskCheckinPage.tsx` (`HV0001` tested live -> 409 conflict handling verified) |
| A15 | Quét QR | **PASS (Decoder)** / **Hardware ngoài phạm vi** | Tích hợp `jsqr` trong `KioskCheckinPage.tsx` |
| A16 | Xác thực thiết bị Kiosk & giờ hoạt động chi nhánh | **PASS** | `POST /api/v1/auth/kiosk-login`, hiển thị giờ mở cửa động (`00:00 – 23:59` trên `fitnesslife_dev`) |
| A17 | Hiển thị kết quả Check-in / Check-out | **PASS** | `KioskCheckinPage.tsx` |
| A18 | Tự động reset giao diện Kiosk | **PASS** | `KioskCheckinPage.tsx` |

## 2. Module B — Member Portal

| ID | Chức năng | Trạng thái | Bằng chứng triển khai |
|---|---|---|---|
| B01 | Tổng quan hội viên (`/member`) | **PASS** | `MemberOverviewPage.tsx`, `GET /api/v1/member-portal/overview` |
| B02 | Thông tin cá nhân & cập nhật hồ sơ | **PASS** | `MemberOverviewPage.tsx` (tab Hồ sơ cá nhân) |
| B03 | Hạng hội viên (`Silver` / `Gold` / `Platinum`) | **PASS** | `MemberOverviewPage.tsx` |
| B04 | Tổng chi tiêu năm | **PASS** | `MemberOverviewPage.tsx` |
| B05 | Điểm tích lũy | **PASS** | `MemberOverviewPage.tsx` |
| B06 | Gói tập đang hiệu lực (tối đa 3 thẻ + tổng số + "Xem tất cả gói tập") | **PASS** | `MemberOverviewPage.tsx`, `hoang_memberships.test.tsx` (0, 1, 3, 4, 10, 20 gói) |
| B07 | Quản lý gói tập (`/member/memberships`, 6 gói/trang, filter, sort, semantics PT/Gym) | **PASS** | `MemberMembershipsPage.tsx`, `GET /api/v1/member-portal/memberships` |
| B08 | Số buổi PT còn lại / đã đặt / có thể đặt | **PASS** | Ẩn số buổi PT trên gói Gym/Yoga; phân tách 3 chỉ số trên gói PT |
| B09 | Cửa hàng online (`/member/plans`) & Chọn chi nhánh | **PASS** | `MemberStorePage.tsx` |
| B10 | Danh sách sản phẩm & gói dịch vụ | **PASS** | `MemberStorePage.tsx` |
| B11 | Giỏ hàng & tính tiền phía server | **PASS** | `MemberStorePage.tsx` + `memberPortalService` |
| B12 | Checkout (`VNPay`, `Thẻ`) | **PASS** | `MemberCheckoutPage.tsx` |
| B13 | Mock Payment Gateway (`TEST MODE`) | **PASS** | `MemberPaymentGatewayPage.tsx` |
| B14 | Payment Processing | **PASS** | `MemberPaymentGatewayPage.tsx` |
| B15 | Payment Success (`/member/payment-result`) | **PASS** | `MemberPaymentResultPage.tsx` |
| B16 | Payment Failed & Hủy/Thử lại thanh toán | **PASS** | `MemberPaymentResultPage.tsx` |
| B17 | Danh sách hóa đơn (`/member/invoices`, tìm kiếm, lọc, phân trang) | **PASS** | `MemberInvoicesPage.tsx` |
| B18 | Chi tiết hóa đơn (`/member/invoices/:id`, trạng thái 400/404) | **PASS** | `MemberInvoiceDetailPage.tsx` |
| B19 | Đặt lịch PT (`sp_dat_lich_hen_pt`) | **PASS** | `MemberPtBookingPage.tsx`, `POST /api/v1/member-portal/pt/appointments` |
| B20 | Danh sách lịch hẹn PT | **PASS** | `MemberPtBookingPage.tsx` (tab `Lịch hẹn của tôi`) |
| B21 | Đổi lịch PT (`sp_doi_lich_hen_pt`) | **PASS** | `MemberPtBookingPage.tsx` (nút `Đổi lịch` trong modal `Chi tiết lịch hẹn PT`), `PATCH /api/v1/member-portal/pt/appointments/:appointmentId/reschedule` |
| B22 | Hủy lịch PT (`sp_huy_lich_hen_pt`) | **PASS** | `MemberPtBookingPage.tsx`, `DELETE /api/v1/member-portal/pt/appointments/:appointmentId` |
| B23 | Lịch sử check-in, tập PT, hóa đơn (`/member/history`) | **PASS** | `MemberHistoryPage.tsx` |
| B24 | Đánh giá buổi tập PT | **PASS** | `MemberHistoryPage.tsx` |
| B25 | Bảo mật Webhook (HMAC-SHA256), CORS, Error Masking | **PASS** | `server/tests/hoang_remediation_security.test.ts`, `error.middleware.ts` |

