# 15 — Remediation Plan

## 1. Cần xử lý trước khi tạo PR / Merge vào `main`
1. **`F-REV-01` (HIGH)**: Sửa `member-portal.service.ts:122` bắt buộc `body.signature` khi `env.VNPAY_WEBHOOK_SECRET` được thiết lập.
2. **`F-REV-02` (HIGH)**: Thêm rate limiting cho `authRouter` (`server/src/modules/auth/auth.routes.ts`).
3. **`F-REV-03` & `F-REV-04` (MEDIUM)**: Chặn localhost CORS ở `production` (`server/src/app.ts`) và ẩn Dev Switcher trong `Header.tsx` bằng `import.meta.env.DEV`.
4. **`F-REV-08` & `F-REV-09` (MEDIUM)**: Sửa tính `isExpired` trên `HOA_DON.NgayLap` theo thời gian PostgreSQL và fix `TypeError (...toLowerCase)` khi logout về `/login`.

## 2. Có thể xử lý trong sprint tiếp theo / bàn giao có điều kiện
5. **`F-REV-05` (MEDIUM)**: Bổ sung UI hoàn thiện hồ sơ (`/complete-profile`) cho hội viên mới đăng ký.
6. **`F-REV-06` (MEDIUM)**: Chuyển `reschedulePtAppointment` sang `CALL public.sp_doi_lich_hen_pt`.
7. **`F-REV-10..F-REV-14` (LOW)**: Việt hóa `ErrorPages.tsx`, map `P0001`, đọc giờ mở cửa Kiosk từ API, tích hợp QR decoder nếu triển khai phần cứng camera.
8. **External Dependencies (`BLOCKED`)**: Cấu hình `GOOGLE_CLIENT_ID` và `SMTP_*` thật trên môi trường triển khai để kích hoạt Google OAuth và gửi email xác thực/quên mật khẩu.

