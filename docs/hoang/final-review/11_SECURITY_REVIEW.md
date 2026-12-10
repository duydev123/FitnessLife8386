# 11 — Security Review

## Kết quả kiểm tra bảo mật
- **Secrets & Git Hygiene**: PASS — Không có file `.env`, password, JWT secret, OAuth secret hay SMTP credential bị commit trong Git (`git ls-files`); `.gitignore` loại trừ `.env` và `.env.*`.
- **Database Least Privilege**: PASS — `dbPool` và `authPool` dùng role non-superuser (`app_runtime_user`, `auth_runtime_user`).
- **RBAC & IDOR**: PASS — Tất cả endpoint `/member-portal/*` áp dụng `requireAuth` + `requireRole(ROLES.MEMBER)` và kiểm tra ownership (`MaHoiVien`) cho hóa đơn, thanh toán, lịch hẹn PT, đánh giá.
- **SQL Injection & Input Validation**: PASS — Toàn bộ truy vấn dùng parameterized queries (`$1, $2...`) và Zod `validateRequest`.
- **Server-side Price Integrity**: PASS — Giá gói, giá sản phẩm, chiết khấu hạng hội viên được tính lại hoàn toàn từ PostgreSQL.
- **Mock Payment Production Guard**: PASS — `assertMockPaymentEnabled()` chặn callback/retry/cancel khi `NODE_ENV === 'production'`.

## Điểm cần khắc phục (Security Findings)
1. **[HIGH] `F-REV-01` — Bỏ qua kiểm tra chữ ký Webhook khi thiếu `body.signature`** (`server/src/modules/member-portal/member-portal.service.ts:122`): Điều kiện `if (env.VNPAY_WEBHOOK_SECRET && body.signature)` cho phép bỏ qua xác thực HMAC nếu request không gửi kèm `signature`. Cần bắt buộc `body.signature` khi `env.VNPAY_WEBHOOK_SECRET` được thiết lập.
2. **[HIGH] `F-REV-02` — Thiếu Rate Limiting trên Auth Router** (`server/src/modules/auth/auth.routes.ts:22-57`): Các endpoint `/login`, `/register`, `/forgot-password`, `/reset-password`, `/kiosk-login` chưa có rate limiting chống brute-force (khác với `checkinRouter` đã có `kioskRateLimit.middleware.ts`).
3. **[MEDIUM] `F-REV-03` — CORS Production vẫn cho phép `localhost:5173`** (`server/src/app.ts:13-18`).
4. **[MEDIUM] `F-REV-04` — Dev Role/Branch Switcher trong `Header.tsx` chưa ẩn ở Production** (`client/src/components/layout/Header.tsx:114-145, 189-330`).

