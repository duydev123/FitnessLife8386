# 05 — Payment Reliability Report

- **`F-REV-08` (Expiration & Timezone)**: Đã xử lý tận gốc lệch 7 giờ giữa `HOA_DON.NgayLap` (`TIMESTAMP` không timezone trong `Etc/UTC`) và `Date.now()` của Node.js bằng cách tính `ngaylap`, `expires_at` (`AT TIME ZONE current_setting('TimeZone')`) và `is_expired` (`LOCALTIMESTAMP > (NgayLap + INTERVAL '15 minutes')`) trực tiếp trên PostgreSQL. Backend từ chối thanh toán quá hạn với `410 PAYMENT_SESSION_EXPIRED`; `retryPendingPayment` làm mới `NgayLap = CURRENT_TIMESTAMP`. Kiểm chứng trình duyệt trên hóa đơn mới `HD_HCUIJS1EC2`: không còn cảnh báo quá 15 phút.
- **`F-REV-07` (Idempotency)**: `processPaymentCallback` và `processExternalWebhook` bọc trong `withTransaction` + `SELECT ... FOR UPDATE` chống race condition đa instance khi xác nhận/hủy hóa đơn. `checkoutIdempotencyCache` (120s in-memory `Map`) vẫn dùng cho `POST /store/checkout` trong phạm vi single-instance vì schema `HOA_DON` không thêm cột `IdempotencyKey` mới.
- **`F-REV-14` (Centralized Payment Mode)**: Tập trung tại `getPaymentMode()` (`'DISABLED'` khi `production`, `'SIMULATED_SANDBOX'` khi dev/test).

