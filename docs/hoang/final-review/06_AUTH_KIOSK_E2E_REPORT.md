# 06 — Authentication & Kiosk E2E Report

## Authentication (`AUTH-01` .. `AUTH-22`)
- **AUTH-01 Đăng nhập hợp lệ (`member@example.com`)**: **PASS** — Chuyển hướng `/member`.
- **AUTH-02 Sai mật khẩu & AUTH-03 Tài khoản không tồn tại**: **PASS** — HTTP `401`, hiển thị thông báo chung `"Email hoặc mật khẩu không chính xác"` (không lộ user enumeration).
- **AUTH-06/08 Tab Đăng ký & Quên mật khẩu**: **PASS (UI & API)** — `POST /auth/register` tạo tài khoản pending qua `sp_auth_dang_ky_hoi_vien`.
- **AUTH-09/12/13 Xác thực email & Đặt lại mật khẩu qua SMTP**: **BLOCKED** — Chưa cấu hình SMTP thật; backend trả về `emailServiceConfigured: false` trung thực, không giả lập.
- **AUTH-19 Google OAuth**: **BLOCKED** — `GOOGLE_CLIENT_ID` chưa cấu hình; `POST /auth/google` trả `503 OAUTH_NOT_CONFIGURED`.
- **AUTH-20 Complete Profile**: **PARTIAL** — Backend `POST /auth/complete-profile` đã có, nhưng Frontend chưa có form/trang hoàn thiện hồ sơ cho user mới đăng ký có `profileCompleted: false` (Finding `F-REV-05`).
- **AUTH-17/18 Phân quyền 5 vai trò & truy cập trái phép**: **PASS** — Member truy cập `/branch-manager` hoặc `/kiosk` bị chuyển hướng ngay sang `/unauthorized`.
- **AUTH-21 Refresh browser (F5)**: **PASS** — Giữ phiên đăng nhập sau khi tải lại trang.
- **AUTH-15 Logout / Thoát Kiosk**: **PARTIAL** — Phiên được thoát về `/login`, nhưng phát sinh `Uncaught (in promise) TypeError: Cannot read properties of undefined (reading 'toLowerCase')` trên console (Finding `F-REV-09`).

## Kiosk (`KIOSK-01` .. `KIOSK-18`)
- **KIOSK-01 Xác thực thiết bị**: **PASS** — `Enter Kiosk Terminal` qua `POST /auth/kiosk-login` gắn `branchId = CN01`, hiển thị `0/200 (0%)`.
- **KIOSK-03/05/16/17 Check-in mã `HV0001` & Auto-reset**: **PASS** — Check-in thành công (`CI_1000007`, occupancy tăng lên `1/200 (0.5%)`), tự động xóa thông tin hội viên sau 8 giây để bảo mật.
- **KIOSK-09 Check-in trùng**: **PASS** — Tra cứu lại `HV0001` trả `409 Conflict` `"Hội viên HV0001 đang có phiên check-in chưa check-out"` và hiển thị nút `Check-out ra về`.
- **KIOSK-04 Quét QR camera**: **PARTIAL** — `KioskCheckinPage.tsx:93-105` mới kiểm tra quyền `getUserMedia` và dừng stream ngay, chưa tích hợp thư viện decode QR từ frame camera (Finding `F-REV-11`).

