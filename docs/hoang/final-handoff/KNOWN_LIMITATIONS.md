# KNOWN LIMITATIONS & EXTERNAL DEPENDENCIES

## 1. Giới hạn kỹ thuật & Phụ thuộc dịch vụ ngoài (thuộc phạm vi Hoàng)

| Hạng mục | Trạng thái | Mô tả & Hành động cần thiết |
|---|---|---|
| Google OAuth (`A04`) | **BLOCKED (Credentials)** | Chưa có `GOOGLE_CLIENT_ID` thật trong môi trường dev; backend trả `503 OAUTH_NOT_CONFIGURED` an toàn thay vì giả lập đăng nhập. Khi triển khai thật chỉ cần cấu hình `GOOGLE_CLIENT_ID`. |
| Email SMTP (`A03`, `A05`) | **BLOCKED (SMTP ngoài)** | Chưa cấu hình SMTP server thật; `POST /api/v1/auth/register` và forgot-password trả `emailServiceConfigured: false` trung thực, không giả vờ đã gửi mail. |
| Camera phần cứng Kiosk (`A15`) | **Decoder verified** | Bộ giải mã QR (`jsqr`) đã được tích hợp và kiểm thử logic; quét camera trực tiếp phụ thuộc thiết bị phần cứng có webcam/scanner. |
| Idempotency checkout (`F-REV-07`) | **Single-instance in-memory** | `checkoutIdempotencyCache` lưu in-memory trên backend do giữ nguyên schema `HOA_DON` (không thêm cột mới). Nếu scale nhiều instance cần chuyển sang Redis hoặc bảng DB. |
| Thanh toán online (`B13`–`B16`) | **SIMULATED_SANDBOX** | Sử dụng cổng thanh toán giả lập (`TEST MODE`) với xác thực chữ ký HMAC-SHA256 cho external webhook (`POST /api/v1/member-portal/store/webhook`) trước khi tích hợp VNPay/Thẻ thật. |

## 2. Vấn đề phát hiện ở module ngoài phạm vi (PR #11 — HQ Backend)

- Khi chạy `server/tests/hq.test.ts` trên nhánh sau merge `origin/main` (`1556beb`) với user least-privilege `app_runtime_user`, cả **5/5 tests của HQ bị cancelled** do lỗi PostgreSQL:
  `42501: permission denied for table lich_su_cong_tac`.
- Ghi nhận thêm từ đánh giá PR #11: một số truy vấn HQ dùng `dbPool` thay vì `hqPool`, dùng `DELETE` trực tiếp / `REFRESH MATERIALIZED VIEW`, và thiếu `requireRole` trên `/inventory/products` và `/memberships/tiers`.
- **Lưu ý**: Các mục này thuộc module HQ của Huy (đã merge vào `main`), không thuộc phạm vi PR của Hoàng nên được giữ nguyên và ghi nhận riêng để team HQ xử lý.

