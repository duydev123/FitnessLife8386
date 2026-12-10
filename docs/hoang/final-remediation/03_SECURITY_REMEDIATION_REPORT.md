# 03 — Security Remediation Report

- **`F-REV-01` (Webhook Signature)**: `POST /api/v1/member-portal/store/webhook` tách biệt khỏi sandbox endpoint `/store/payment-callback`. Yêu cầu `VNPAY_WEBHOOK_SECRET` (503 nếu thiếu), bắt buộc `signature` HMAC-SHA256 `timingSafeEqual` trên `${maHoaDon}:${amount}:${paymentMethod}:${transactionRef}:${status}` và đối chiếu `ThanhTien`, `HinhThucThanhToan`, `transactionRef` với PostgreSQL.
- **`F-REV-02` (Auth Rate Limiting)**: [authRateLimit.middleware.ts](file:///C:/FitnessLife/FitnessLife8386/server/src/middleware/authRateLimit.middleware.ts) áp dụng giới hạn phân tầng theo IP (`req.ip`) và định danh tài khoản cho `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`, `/refresh`, `/google`, `/kiosk-login`, trả HTTP `429` tiếng Việt + `Retry-After`.
- **`F-REV-03` (Production CORS)**: `resolveAllowedCorsOrigins()` trong [app.ts](file:///C:/FitnessLife/FitnessLife8386/server/src/app.ts) loại bỏ `localhost:5173` và `*` khi `NODE_ENV === 'production'`.
- **`F-REV-04` (Dev Switcher)**: `Header.tsx` bọc khối `Chuyển chi nhánh làm việc` và `Chuyển nhanh vai trò` bằng `import.meta.env.DEV`; đã kiểm tra bundle `client/dist/assets/*.js` có **0** chuỗi Dev Switcher.

