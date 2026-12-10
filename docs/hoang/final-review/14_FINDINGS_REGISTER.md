# 14 — Findings Register

| ID | Severity | Req | File / Location | Mô tả & Tác động | Đề xuất xử lý |
|---|---|---|---|---|---|
| `F-REV-01` | HIGH | B15 | `server/src/modules/member-portal/member-portal.service.ts:122` | `if (env.VNPAY_WEBHOOK_SECRET && body.signature)` cho phép bỏ qua kiểm tra chữ ký nếu không gửi `signature` | Bắt buộc kiểm tra `body.signature` khi `VNPAY_WEBHOOK_SECRET` được cấu hình |
| `F-REV-02` | HIGH | A01–A06 | `server/src/modules/auth/auth.routes.ts:22-57` | Thiếu rate limiting trên `/login`, `/register`, `/forgot-password`, `/reset-password`, `/kiosk-login` | Thêm rate limiter cho `authRouter` |
| `F-REV-03` | MEDIUM | — | `server/src/app.ts:13-18` | CORS vẫn cho phép `localhost:5173` ở `production` | Chỉ cho phép `localhost` khi `NODE_ENV !== 'production'` |
| `F-REV-04` | MEDIUM | A11 | `client/src/components/layout/Header.tsx:114-145,189-330` | Dev Role/Branch Switcher (`signInDemo`) không bị ẩn ở production build | Bọc điều kiện `import.meta.env.DEV` tương tự `LoginPage.tsx` |
| `F-REV-05` | MEDIUM | A07 | `client/src/pages/auth/LoginPage.tsx:116-117` | Thiếu UI form cho `POST /api/v1/auth/complete-profile` khi `profileCompleted === false` | Bổ sung form/route hoàn thiện hồ sơ hội viên |
| `F-REV-06` | MEDIUM | B23 | `server/src/modules/member-portal/member-portal.repository.ts:1035-1049` | `reschedulePtAppointment` dùng `UPDATE` trực tiếp thay vì `CALL public.sp_doi_lich_hen_pt` | Chuyển sang gọi `sp_doi_lich_hen_pt` |
| `F-REV-07` | MEDIUM | B13 | `server/src/modules/member-portal/member-portal.service.ts:8-11,75-95` | Idempotency cache in-memory (`Map`), không chia sẻ đa instance | Ghi nhận chuyển sang DB/Redis nếu scale |
| `F-REV-08` | MEDIUM | B14 | `server/src/modules/member-portal/member-portal.repository.ts:633-635` | `isExpired` báo quá 15 phút ngay khi vừa tạo hóa đơn do lệch TZ giữa `TIMESTAMP` và `Date.now()` | Chuẩn hóa tính `expiresAt` theo `NOW()` trên PostgreSQL (`EXTRACT(EPOCH FROM ...)`) |
| `F-REV-09` | MEDIUM | A10 | Console khi Logout / Thoát Kiosk về `/login` | Phát sinh `TypeError: Cannot read properties of undefined (reading 'toLowerCase')` | Kiểm tra null-safety ở handler logout / chuyển hướng `/login` |
| `F-REV-10` | LOW | — | `server/src/middleware/error.middleware.ts:14-31,98` | Chưa map lỗi `P0001` từ trigger/SP; `mapPostgresError` trả `err.constraint` | Map `P0001` sang 400/422 thân thiện |
| `F-REV-11` | LOW | A15 | `client/src/pages/kiosk/KioskCheckinPage.tsx:93-105` | Nút quét QR mới kiểm tra quyền camera, chưa decode QR frame | Tích hợp thư viện đọc QR (vd `html5-qrcode`) khi cần |
| `F-REV-12` | LOW | — | `client/src/pages/errors/ErrorPages.tsx:7-9,19-21` | `UnauthorizedPage` & `NotFoundPage` còn text tiếng Anh (`Access Denied`, `Back to Login`) | Việt hóa đồng bộ toàn bộ ErrorPages |
| `F-REV-13` | LOW | A16 | `client/src/components/layout/KioskLayout.tsx:76` | Hardcode `Giờ mở cửa: 05:30 – 22:30` | Đọc từ API occupancy chi nhánh |
| `F-REV-14` | LOW | B14 | `server/src/modules/member-portal/member-portal.repository.ts:509` | `createOnlineInvoice` hardcode `paymentMode: 'SIMULATED_SANDBOX'` | Trả `DISABLED` khi `NODE_ENV === 'production'` |
| `F-REV-15` | INFO | — | `server/src/config/env.ts:18` | Fallback `PGUSER='postgres'` nếu không có `DATABASE_URL` | Giữ cấu hình `.env` chuẩn `app_runtime_user` |
| `F-REV-16` | INFO | B01 | `client/src/pages/member/MemberOverviewPage.tsx:198` | Lời chào `"Chào buổi sáng"` cố định | Có thể tính theo giờ thực tế |

