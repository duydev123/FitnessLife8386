# 03 — Backend Implementation & API Contracts

## 1. Authentication (`/api/v1/auth`)
- `POST /api/v1/auth/register` — Calls `sp_auth_dang_ky_hoi_vien`, forces `VaiTro = 'member'`, hashes password with `scrypt`, stores SHA-256 verification token in `TOKEN_XAC_THUC`. Reports `emailServiceConfigured: false` when `SMTP_HOST` is unset.
- `POST /api/v1/auth/verify-email` — Consumes `EMAIL_VERIFY` token via `sp_auth_xac_thuc_token`.
- `POST /api/v1/auth/complete-profile` (`ROLES.MEMBER`) — Creates `HOI_VIEN` with mandatory `GioiTinh` & `Email` (`UIDEC-05`) and links via `sp_auth_lien_ket_hoi_vien`.
- `POST /api/v1/auth/login` — Verifies `TAI_KHOAN`, enforces `Tạm khóa` / `Chờ xác thực`, persists session in `PHIEN_DANG_NHAP`, issues JWT access + refresh tokens. (Supports `demo/demo` preview in non-production.)
- `POST /api/v1/auth/refresh` — Rotates refresh token via `sp_auth_xoay_refresh_token` with reuse detection.
- `POST /api/v1/auth/logout` — Revokes session via `sp_auth_thu_hoi_phien`.
- `POST /api/v1/auth/forgot-password` & `POST /api/v1/auth/reset-password` — Single-use `PASSWORD_RESET` token + session revocation.
- `POST /api/v1/auth/google` — Returns `503 OAUTH_NOT_CONFIGURED` when `GOOGLE_CLIENT_ID` is unset.
- `POST /api/v1/auth/kiosk-login` — Authenticates `THIET_BI_KIOSK` and binds `branchId`.
- `GET /api/v1/auth/me` — Returns current `AuthUser`.

## 2. Kiosk Check-in / Check-out (`/api/v1/checkin`)
- `POST /api/v1/checkin` — Protected by `kioskRateLimit`, `requireRole`, `requireBranchScope`; calls `sp_checkin`.
- `POST /api/v1/checkin/checkout` — Protected by `kioskRateLimit`; calls `sp_checkout`.
- `GET /api/v1/checkin/occupancy/:branchId` — Minimizes PII (`activeSessions: []`) when called by `ROLES.KIOSK`.

## 3. Member Portal (`/api/v1/member-portal`, `ROLES.MEMBER` only)
- `GET /overview`, `PATCH /profile`
- `GET /store/catalog`, `POST /store/checkout` (`VNPay` | `Thẻ`, `KenhLap = 'Online'`, `MaNhanVien = NULL`, server-side pricing), `POST /store/payment-callback` (idempotent `sp_thanh_toan_hoa_don`)
- `GET /pt/options`, `GET /pt/slots`, `POST /pt/appointments` (`sp_dat_lich_hen_pt`), `PATCH /pt/appointments/:appointmentId/reschedule`, `PATCH /pt/appointments/:appointmentId/cancel`
- `GET /history/checkins` (partition-pruned `ThoiGianVao`), `GET /history/pt`, `GET /history/invoices`, `POST /reviews` (1–5 stars on completed sessions owned by member)
