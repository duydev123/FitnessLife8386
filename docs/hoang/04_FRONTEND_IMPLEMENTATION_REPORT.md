# 04 — Frontend Implementation Report (Auth, Kiosk & Member Portal)

## 1. Screens Implemented (Stitch-Synchronized Shared UI)
1. **Login / Register / Forgot Password (`client/src/pages/auth/LoginPage.tsx`, `/login`)**:
   - Stitch `auth/login` (`Chào mừng trở lại FitnessLife`, tab `Đăng nhập` / `Đăng ký` / `Quên mật khẩu`, Google OAuth button, and Dev Preview role switcher in non-production).
2. **Kiosk Terminal (`client/src/pages/kiosk/KioskCheckinPage.tsx`, `/kiosk`)**:
   - Stitch `kiosk/kiosk-checkin` (QR scanner frame + camera permission check + manual `MaHoiVien` input, duplicate-submission prevention, 8-second auto-reset).
3. **Member Overview (`client/src/pages/member/MemberOverviewPage.tsx`, `/member`)**:
   - Stitch `member/member-overview` (tier, annual spend, loyalty points, active packages, upcoming PT, recent check-ins, profile edit modal).
4. **Member Online Store (`client/src/pages/member/MemberStorePage.tsx`, `/member/plans`)**:
   - Stitch `member/member-store` (branch filter, `DICH_VU_CHI_NHANH` status, `TON_KHO` status, cart, `VNPay`/`Thẻ` checkout, Sandbox confirmation modal).
5. **Member PT Booking (`client/src/pages/member/MemberPtBookingPage.tsx`, `/member/pt-booking`)**:
   - Stitch `member/member-pt-booking` (branch/package/trainer/slot selection, `sp_dat_lich_hen_pt`, cancel appointment).
6. **Member History & Reviews (`client/src/pages/member/MemberHistoryReviewsPage.tsx`, `/member/history`)**:
   - Stitch `member/member-history-reviews` (check-in history with date filter & pagination, PT history with 1–5 star review modal, invoice history).
