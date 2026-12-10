# Backend & Frontend Smoke Test Report — FitnessLife8386

## 1. Cấu hình môi trường chạy thực tế

- **Database:** `fitnesslife_dev` (`127.0.0.1:5434`, timezone `Asia/Ho_Chi_Minh`)
- **Backend URL:** `http://localhost:4000` (Express + TypeScript, sử dụng least-privilege roles `app_runtime_user` cho `DATABASE_URL` và `auth_runtime_user` cho `AUTH_DATABASE_URL`, không dùng superuser)
- **Frontend URL:** `http://localhost:5173` (React + Vite, trả về HTTP 200)
- **Health check (`GET /api/v1/health`):** `status: ok`, `database.connected: true`

## 2. Kết quả kiểm thử thực tế (API & DB thật)

| Hạng mục kiểm thử | Kịch bản thực tế đã chạy | Kết quả |
|---|---|---|
| Đăng nhập 5 vai trò | `POST /api/v1/auth/login` cho `member`, `frontdesk`, `trainer`, `manager`, `admin` (`@example.com`) | **PASS** (5/5 HTTP 200, đúng `role` & `branchId`) |
| Tài khoản chưa xác thực / bị khóa | `POST /api/v1/auth/login` cho `unverified@example.com` và `locked@example.com` | **PASS** (bị từ chối HTTP 403) |
| Role-Based Access Control (RBAC) | `member` gọi `/reports/revenue/monthly` & `/inventory/stock`; `frontdesk` gọi `/member-portal/overview` | **PASS** (từ chối HTTP 403) |
| Member Overview | `GET /api/v1/member-portal/overview` bằng token `member@example.com` | **PASS** (`maHoiVien=HV0001`, 3 gói đang hoạt động) |
| Danh sách sản phẩm & gói tập | `GET /api/v1/member-portal/store/catalog?branchId=CN01` | **PASS** (16 gói dịch vụ, 32 sản phẩm) |
| Đặt lịch & hủy lịch PT | `GET /member-portal/pt/options`, `GET /member-portal/pt/slots`, `POST /member-portal/pt/appointments`, `PATCH /member-portal/pt/appointments/:id/cancel` | **PASS** (tạo và hủy thành công `LH_G3OQ8AEFED`) |
| Kiosk Check-in / Check-out | `POST /api/v1/auth/kiosk-login` (`KIOSK-CN01-01`), `POST /api/v1/checkin` (`HV0001`), `POST /api/v1/checkin/checkout` (`HV0001`), từ chối `HV0002` hết hạn | **PASS** (Check-in/out 200; `HV0002` bị từ chối HTTP 422) |
| Lịch sử & đánh giá | `GET /member-portal/history/checkins` (15 items), `/history/pt` (8 items), `/history/invoices` (4 items) | **PASS** |
| Dashboard doanh thu & Quản lý tồn kho | `GET /api/v1/dashboard/overview`, `GET /api/v1/reports/branch-overview?branchId=CN01`, `GET /api/v1/reports/revenue/monthly?branchId=CN01`, `GET /api/v1/inventory/stock` | **PASS** (HTTP 200) |
| Google OAuth | `POST /api/v1/auth/google` khi `GOOGLE_CLIENT_ID` trống trong `server/.env` | **BLOCKED** (HTTP 503 — thiếu OAuth Client ID thật) |
| SMTP / Email Verification | `POST /api/v1/auth/forgot-password` khi `SMTP_HOST` trống trong `server/.env` | **BLOCKED** (`emailServiceConfigured: false` — chưa cấu hình SMTP server) |

## 3. Những vấn đề chưa hoàn thành / Phụ thuộc bên ngoài

1. **Google OAuth (`BLOCKED`):** Cần cấu hình `GOOGLE_CLIENT_ID` (và `VITE_GOOGLE_CLIENT_ID` ở `client/.env`) từ Google Cloud Console để kích hoạt đăng nhập Google thực tế.
2. **SMTP Email Delivery (`BLOCKED`):** Cần cấu hình `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` trong `server/.env` để gửi email xác thực và đặt lại mật khẩu.

