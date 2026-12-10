# 02 — Requirements Traceability Matrix (A01–A18 & B01–B28)

## Module A — Trang chung & Kiosk

| ID | Requirement | Frontend | Backend | Database | Test | Status | Evidence |
|---|---|---|---|---|---|---|---|
| A01 | Đăng nhập | `LoginPage.tsx` (`/login`) | `POST /api/v1/auth/login` | `TAI_KHOAN` | `hoang_auth_kiosk_member.test.tsx`, Browser AUTH-01..03 | PASS | `auth.service.ts`, `auth_desktop` screenshot |
| A02 | Đăng ký hội viên | `LoginPage.tsx` (Tab Đăng ký) | `POST /api/v1/auth/register` | `sp_auth_dang_ky_hoi_vien` | `hoang_auth_kiosk_member.test.tsx`, Browser UI | PASS | `auth.repository.ts:76` |
| A03 | Xác thực email | `LoginPage.tsx` (token view) | `POST /api/v1/auth/verify-email` | `sp_auth_xac_thuc_token`, `TOKEN_XAC_THUC` | `auth.service.ts:81` | BLOCKED (SMTP) | Chờ cấu hình SMTP thật để test gửi mail |
| A04 | Đăng nhập Google | `LoginPage.tsx` (Google button) | `POST /api/v1/auth/google` | `OAUTH_LIEN_KET` | Server test (`503 OAUTH_NOT_CONFIGURED`) | BLOCKED (OAuth) | `auth.service.ts:293-313` |
| A05 | Quên mật khẩu | `LoginPage.tsx` | `POST /api/v1/auth/forgot-password` | `TOKEN_XAC_THUC` | Browser UI | BLOCKED (SMTP) | Trả về `emailServiceConfigured: false` khi chưa có SMTP |
| A06 | Đặt lại mật khẩu | `LoginPage.tsx` | `POST /api/v1/auth/reset-password` | `TAI_KHOAN`, `TOKEN_XAC_THUC` | Code verified | PARTIAL | Phụ thuộc token từ email |
| A07 | Hoàn thiện hồ sơ | Chưa có UI form | `POST /api/v1/auth/complete-profile` | `HOI_VIEN`, `sp_auth_lien_ket_hoi_vien` | Backend only | PARTIAL | Finding F-REV-05 (MEDIUM) |
| A08 | Session management | `AuthContext.tsx` | `GET /api/v1/auth/me` | `PHIEN_DANG_NHAP` | Browser F5 reload | PASS | Giữ phiên sau F5 |
| A09 | Refresh token | `apiClient.ts` | `POST /api/v1/auth/refresh` | `PHIEN_DANG_NHAP` | Code verified | PASS | `auth.routes.ts:44` |
| A10 | Đăng xuất | `Sidebar.tsx`, `Header.tsx` | `POST /api/v1/auth/logout` | `PHIEN_DANG_NHAP` | Browser logout (lỗi console nhỏ) | PARTIAL | Finding F-REV-09 (JS `TypeError` khi logout) |
| A11 | Phân quyền 5 vai trò | `router.tsx`, `navigation.ts` | `requireRole`, `requireBranchScope` | `TAI_KHOAN.VaiTro` | Browser 5 roles + `/unauthorized` | PASS | Cross-module smoke test PASS |
| A12 | Kiosk check-in | `KioskCheckinPage.tsx` | `POST /api/v1/checkin` | `sp_checkin`, `CHECK_IN`, `CHECK_IN_ACTIVE` | Browser `HV0001` | PASS | `CI_1000007`, occupancy `1/200` |
| A13 | Kiosk check-out | `KioskCheckinPage.tsx` | `POST /api/v1/checkin/checkout` | `sp_checkout`, `CHECK_IN_ACTIVE` | Browser & server test | PASS | `checkin.repository.ts:87` |
| A14 | Nhập mã hội viên | `KioskCheckinPage.tsx` | `POST /api/v1/checkin` | `HOI_VIEN` | Browser `HV0001` | PASS | `kiosk_checkin_success.png` |
| A15 | Quét QR | `KioskCheckinPage.tsx` | — | — | Code inspection | PARTIAL | Finding F-REV-11 (camera placeholder, chưa decode QR) |
| A16 | Xác thực thiết bị kiosk | `LoginPage.tsx` (Kiosk terminal) | `POST /api/v1/auth/kiosk-login` | `THIET_BI_KIOSK` | Server test + Browser `/kiosk` | PASS | Bound `branchId` |
| A17 | Hiển thị kết quả | `KioskCheckinPage.tsx` | `checkin.service.ts` | `CHECK_IN` | Browser `HV0001` + 409 dup | PASS | Hiển thị đúng tên, mã phiên, chi nhánh |
| A18 | Tự động reset kiosk | `KioskCheckinPage.tsx` | — | — | Browser (8s auto-clear) | PASS | Tự xóa panel sau 8 giây |

## Module B — Member Portal

| ID | Requirement | Frontend | Backend | Database | Test | Status | Evidence |
|---|---|---|---|---|---|---|---|
| B01 | Tổng quan hội viên | `MemberOverviewPage.tsx` (`/member`) | `GET /member-portal/overview` | `HOI_VIEN`, `DANG_KY_GOI`, `CHECK_IN` | Browser | PASS | `overview_desktop.png` |
| B02 | Thông tin cá nhân | `MemberOverviewPage.tsx` (Tab Hồ sơ) | `GET /overview`, `PATCH /profile` | `HOI_VIEN` | Browser | PASS | Hiển thị `HV0001`, `Nguyễn Minh Anh` |
| B03 | Hạng hội viên | `MemberOverviewPage.tsx` | `GET /overview` | `HANG_HOI_VIEN` | Browser | PASS | `Platinum` (10%) |
| B04 | Tổng chi tiêu năm | `MemberOverviewPage.tsx` | `GET /overview` | `HOI_VIEN.TongChiTieuNam` | Browser (trước/sau checkout) | PASS | `30.888.300 ₫` → `31.500.300 ₫` |
| B05 | Điểm tích lũy | `MemberOverviewPage.tsx` | `GET /overview` | `HOI_VIEN.DiemTichLuy` | Browser | PASS | `302` → `308` |
| B06 | Gói tập đang hiệu lực | `MemberOverviewPage.tsx` | `GET /overview` | `DANG_KY_GOI` | Browser | PASS | `Gói Gym Toàn Hệ Thống 12 tháng`, `PT 1-1` |
| B07 | Số buổi PT còn lại | `MemberOverviewPage.tsx`, `MemberPtBookingPage.tsx` | `GET /overview`, `GET /pt/options` | `DANG_KY_GOI.SoBuoiConLai` | Browser | PASS | `6 buổi PT` |
| B08 | Cửa hàng online | `MemberStorePage.tsx` (`/member/plans`) | `GET /store/catalog` | `GOI_DICH_VU`, `SAN_PHAM` | Browser | PASS | `store_cart_desktop.png` |
| B09 | Danh sách sản phẩm | `MemberStorePage.tsx` | `GET /store/catalog` | `SAN_PHAM`, `TON_KHO` | Browser | PASS | `BCAA Recovery 400g` |
| B10 | Danh sách gói dịch vụ | `MemberStorePage.tsx` | `GET /store/catalog` | `GOI_DICH_VU`, `DICH_VU_CHI_NHANH` | Browser | PASS | `Gói Gym Linh Hoạt 1 tháng` |
| B11 | Chọn chi nhánh | `MemberStorePage.tsx` | `GET /store/catalog` | `CHI_NHANH` | Browser (`CN02`) | PASS | Đổi sang `CN02` |
| B12 | Giỏ hàng | `MemberStorePage.tsx`, `memberCartStorage.ts` | — | — | Browser | PASS | Thêm/tăng/giảm/xóa/lưu local |
| B13 | Checkout | `MemberCheckoutPage.tsx` (`/member/checkout`) | `POST /store/checkout` | `HOA_DON`, `CHI_TIET_*` | Browser (`HD_HBX50O3B6D`) | PASS | `checkout_desktop.png` |
| B14 | Mock Payment Gateway | `MemberMockPaymentPage.tsx` (`/member/payment/:id`) | `GET /store/payments/:id` | `HOA_DON` | Browser | PASS | `payment_gateway_desktop.png` |
| B15 | Payment Processing | `MemberMockPaymentPage.tsx` | `POST /store/payment-callback` | `sp_thanh_toan_hoa_don` | Browser | PASS | `PAID` / `FAILED` |
| B16 | Payment Success | `MemberPaymentResultPage.tsx` | `GET /history/invoices/:id` | `HOA_DON`, `DANG_KY_GOI` | Browser | PASS | `payment_result_paid_desktop.png` |
| B17 | Payment Failed | `MemberPaymentResultPage.tsx` | `GET /history/invoices/:id` | `HOA_DON` | Browser (`HD_HBXYEYDCE4`) | PASS | Giỏ hàng giữ nguyên khi lỗi |
| B18 | Hủy / Thử lại thanh toán | `MemberPaymentResultPage.tsx`, `MemberInvoiceDetailPage.tsx` | `POST /payments/:id/retry`, `/cancel` | `sp_huy_hoa_don` | Code + API | PASS | `member-portal.repository.ts:780-835` |
| B19 | Danh sách hóa đơn | `MemberInvoicesPage.tsx` (`/member/invoices`) | `GET /history/invoices` | `HOA_DON` | Browser (28 hóa đơn) | PASS | `invoices_list_desktop.png` |
| B20 | Chi tiết hóa đơn | `MemberInvoiceDetailPage.tsx` (`/member/invoices/:id`) | `GET /history/invoices/:id` | `HOA_DON`, `CHI_TIET_*`, `DANG_KY_GOI` | Browser (`HD_HA5P2P6CA5`) | PASS | `invoice_detail_desktop.png` |
| B21 | Đặt lịch PT | `MemberPtBookingPage.tsx` (`/member/pt-booking`) | `POST /pt/appointments` | `sp_dat_lich_hen_pt` | Browser + Server | PASS | `pt_booking_desktop.png` |
| B22 | Danh sách lịch hẹn PT | `MemberPtBookingPage.tsx` | `GET /history/pt` | `LICH_HEN_PT` | Browser (11 lịch hẹn) | PASS | Tab `Lịch hẹn của tôi` |
| B23 | Đổi lịch PT | `MemberPtBookingPage.tsx` | `PATCH /pt/appointments/:id/reschedule` | `LICH_HEN_PT` | Code verified | PARTIAL | Finding F-REV-06 (chạy `UPDATE` trực tiếp thay vì `sp_doi_lich_hen_pt`) |
| B24 | Hủy lịch PT | `MemberPtBookingPage.tsx` | `PATCH /pt/appointments/:id/cancel` | `LICH_HEN_PT` | Code verified | PASS | Kiểm tra ownership |
| B25 | Lịch sử check-in/out | `MemberHistoryReviewsPage.tsx` (`/member/history`) | `GET /history/checkins` | `CHECK_IN` | Browser | PASS | `history_reviews_desktop.png` |
| B26 | Lịch sử tập PT | `MemberHistoryReviewsPage.tsx` | `GET /history/pt` | `LICH_HEN_PT` | Browser | PASS | Tab `Lịch sử tập PT` |
| B27 | Đánh giá buổi tập PT | `MemberHistoryReviewsPage.tsx` | `POST /reviews` | `DANH_GIA_PT` | Code + Server test | PASS | Rating 1–5 sao, kiểm tra completed & ownership |
| B28 | Đồng bộ dữ liệu | `MemberOverviewPage.tsx`, `MemberInvoicesPage.tsx` | PostgreSQL triggers/SPs | `HOI_VIEN`, `TON_KHO`, `DANG_KY_GOI` | Browser (chi tiêu & điểm tăng ngay) | PASS | `30.888.300 ₫` → `31.500.300 ₫` |

