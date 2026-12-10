# 01 — Scope & Implementation Plan (Hoang Module — Auth, Kiosk & Member Portal)

## 1. Official Scope (Synced with `origin/main` at `f1b9212`)
1. **Shared Authentication & Authorization (`auth/login`, `/api/v1/auth/*`)**:
   - Member registration (`sp_auth_dang_ky_hoi_vien`), email verification (`sp_auth_xac_thuc_token`), profile completion (`sp_auth_lien_ket_hoi_vien`), login with `scrypt` password verification, refresh token rotation (`sp_auth_xoay_refresh_token`), logout/revocation (`sp_auth_thu_hoi_phien`), forgot/reset password, Google OAuth config guard (`503 OAUTH_NOT_CONFIGURED` when unconfigured), and Kiosk device authentication (`THIET_BI_KIOSK`).
2. **Kiosk Check-in / Check-out (`kiosk/kiosk-checkin`, `/api/v1/checkin/*`)**:
   - Official `sp_checkin` and `sp_checkout`, `THIET_BI_KIOSK` branch binding, `kioskRateLimit` replay/burst protection, PII minimization (`activeSessions: []` for `KIOSK` role), camera QR permission check with manual fallback, and 8-second auto-reset.
3. **Member Portal (`member/*`, `/api/v1/member-portal/*`)**:
   - **Member Overview (`/member`)**: Profile, tier (`HANG_HOI_VIEN`), annual spend, loyalty points, active packages (`DANG_KY_GOI`), upcoming PT sessions, recent check-ins, and profile edit modal.
   - **Member Online Store (`/member/plans`)**: Branch-scoped catalog (`DICH_VU_CHI_NHANH`, `TON_KHO`), cart, server-side pricing, `KenhLap = 'Online'` (`MaNhanVien = NULL`), `VNPay` / `Thẻ` only (`UIDEC-01`), idempotent `payment-callback` calling `sp_thanh_toan_hoa_don` (Sandbox mode).
   - **Member PT Booking (`/member/pt-booking`)**: Branch/PT/package selection, real slot availability from `LICH_LAM_VIEC_PT` minus `LICH_HEN_PT`, booking via `sp_dat_lich_hen_pt`, reschedule & cancel.
   - **Member History & Reviews (`/member/history`)**: Partition-pruned check-in history (`ThoiGianVao`), PT session history with 1–5 star reviews (`LICH_HEN_PT.DiemDanhGia`, `NhanXet`), and invoice history.

## 2. Out-of-Scope Cleanup
- Removed previous out-of-scope Hoàng implementations (`FrontDeskCheckinPage`, `BranchOverviewPage`, `HqOverviewPage`, `reportsApi.ts`, and duplicate `branches`/`reports` overrides), preserving `origin/main` implementations by Khánh and Duỹ.
