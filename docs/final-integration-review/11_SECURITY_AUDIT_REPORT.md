# 11 — SECURITY AUDIT REPORT

## 1. Các cơ chế bảo mật đã đạt
- **Password hashing**: `scryptSync` + 16-byte random salt + `timingSafeEqual` (`server/src/utils/password.ts`).
- **JWT & Refresh Token**: `jwt.verify` với role allowlist (`ALL_ROLES`), cấm `DEV_JWT_FALLBACK` ở `production`; refresh token dùng SHA-256 hash + xoay vòng (`sp_auth_xoay_refresh_token`) phát hiện token reuse.
- **CORS & Error Masking**: `app.ts` kiểm tra `Origin` allowlist và chặn `*`; `error.middleware.ts` che dấu SQL details/stack trace ở HTTP 500.
- **Webhook HMAC-SHA256**: `handleExternalWebhook` bắt buộc `VNPAY_WEBHOOK_SECRET`, dùng `timingSafeEqual` và đối chiếu `transactionRef`, `amount`, `paymentMethod`, hạn thanh toán trong `FOR UPDATE`.
- **SQL Injection**: Toàn bộ truy vấn dùng `$1, $2...` parameterized bindings; `ORDER BY` ánh xạ qua allowlist.

## 2. Lỗ hổng & Rủi ro bảo mật phát hiện
1. **`F-INT-04` (High — IDOR)**: `POST /api/v1/pt/appointments` cho phép `ROLES.MEMBER` truyền `memberId` bất kỳ trong body mà không kiểm tra `body.memberId === user.memberId`.
2. **`F-INT-07` (High — Least-Privilege Misconfiguration)**: `hqPool` fallback về `dbPool` (`app_runtime_user`) khi thiếu `HQ_DATABASE_URL`, gây `403`/`42501` cho HQ writes; cần tạo riêng `hq_runtime_user` (chỉ cấp `fitnesslife_hq`) và cấu hình `HQ_DATABASE_URL`.
3. **`F-INT-14` (Medium — Cross-branch IDOR)**: `DELETE /api/v1/pt/schedules/:scheduleId` và `GET /api/v1/pt/stats` không kiểm tra `branchId` đối với `BRANCH_MANAGER`.
4. **`F-INT-15` (Medium — Cross-branch IDOR)**: `GET /api/v1/branches/operations/trainers/:staffId/history` thiếu kiểm tra `staffId` có thuộc `user.branchId` hay không.
5. **`F-INT-17` (Low)**: `POST /api/v1/auth/logout` không có `requireAuth` và rate limiting; `authRateLimiters`/`kioskRateLimiters` lưu Map in-memory không có periodic eviction.

