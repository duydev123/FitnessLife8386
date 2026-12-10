# 16 — Proposed Pull Request

## Title
`feat(hoang): complete auth, kiosk QR, member portal payment & invoice flow with security hardening`

## Base & Compare
- **Base**: `main`
- **Compare**: `feat/hoang-module`

## Summary
- **Authentication & Kiosk**:
  - Hoàn thiện Đăng nhập, Đăng ký, Xác thực email, Quên/Đặt lại mật khẩu, Hoàn thiện hồ sơ (`/complete-profile`), Kiosk login (`THIET_BI_KIOSK`), Check-in/Check-out (`sp_checkin`/`sp_checkout`), đọc QR camera bằng `jsqr` và giờ mở cửa động từ PostgreSQL.
  - Bổ sung rate limiting phân tầng (`authRateLimiters`) và Việt hóa `ErrorPages` (403/404).
- **Member Portal**:
  - Hoàn thiện Tổng quan hội viên, Cửa hàng & Giỏ hàng, Checkout → Cổng thanh toán giả lập (`TEST MODE`) → Kết quả thanh toán → Chi tiết đơn hàng → Danh sách hóa đơn (`/member/invoices`), Đặt lịch/Dời lịch (`sp_doi_lich_hen_pt`)/Hủy lịch PT, và Lịch sử & Đánh giá.
  - Đồng bộ toàn bộ giao diện theo Stitch Project `6787140678792170054` (Cal.com Minimalist Monochrome).
- **Security & Reliability**:
  - Tách external webhook `POST /api/v1/member-portal/store/webhook` bắt buộc HMAC-SHA256 + kiểm tra số tiền/phương thức/mã tham chiếu; chặn localhost CORS ở production; ẩn Dev Switcher bằng `import.meta.env.DEV`; chuẩn hóa timezone hạn thanh toán 15 phút theo PostgreSQL `LOCALTIMESTAMP`.

## Test Evidence
- `server/`: `oxlint` (0 warnings), `tsc --noEmit`, `npm test` (**21/21 PASS**), `tsc` build — **PASS**.
- `client/`: `oxlint` (0 warnings), `tsc -b --noEmit`, `vitest run` (**21/21 PASS**), `vite build` — **PASS**.
- `fitnesslife_dev`: 10/10 kiểm tra toàn vẹn dữ liệu đạt 0 vi phạm; kiểm thử trình duyệt E2E + 9 viewports (`320×568` → `1920×1080`) + cross-module smoke test — **PASS**.

