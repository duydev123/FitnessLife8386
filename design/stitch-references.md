# Stitch Design References & Screen Inventory

This document maps the FitnessLife8386 visual design system (Stitch) to the single React + TypeScript frontend (`client/`), covering all five authenticated roles plus the dedicated Kiosk interface.

## 1. Visual Direction
- **Theme**: Clean, high-contrast operational dashboard (`#F8FAFC` canvas, `#FFFFFF` cards, `#0F766E` primary teal, `#F97316` energy orange accent).
- **Kiosk Mode**: High-visibility, touch-friendly full-screen layout (`>= 56px` touch targets, large status feedback banners for Check-in / Check-out).
- **Typography**: `Inter` for UI/data tables (`tabular-nums` for currency VND and metrics), `JetBrains Mono` for member IDs (`MaHoiVien`), invoice codes (`MaHoaDon`), and check-in codes (`MaCheckIn`).

## 2. Role & Screen Matrix (20 Planned Screens)

> **Phase 1 Scope Note**: Only the application shell, routing, auth/role guards, and shared UI primitives are scaffolded in Phase 1. Individual screens are implemented in subsequent phases.

| # | Role / Surface | Screen Name | Route | Primary Database Tables |
|---|---|---|---|---|
| 1 | Public / Auth | Unified Authentication (Login, Register, Verify, Forgot/Reset Password, Profile Completion, Google OAuth & Linking) | `/login` | `HOI_VIEN`, `NHAN_VIEN`, proposed `TAI_KHOAN` |
| 2 | Member | Member Dashboard (Tier, Points, Active Plan) | `/member` | `HOI_VIEN`, `HANG_HOI_VIEN`, `DANG_KY_GOI` |
| 3 | Member | Membership Plans & Online Purchase | `/member/plans` | `GOI_DICH_VU`, `HOA_DON`, `CHI_TIET_DICH_VU`, `DANG_KY_GOI` |
| 4 | Member | PT Booking & Schedule | `/member/pt-booking` | `LICH_LAM_VIEC_PT`, `LICH_HEN_PT` |
| 5 | Member | Check-in History & Invoices | `/member/history` | `CHECK_IN`, `HOA_DON` |
| 6 | Front Desk / Sales | Reception Overview & Live Occupancy | `/front-desk` | `CHECK_IN`, `CHI_NHANH`, `DANG_KY_GOI` |
| 7 | Front Desk / Sales | Member Registration & Lookup | `/front-desk/members` | `HOI_VIEN`, `HANG_HOI_VIEN` |
| 8 | Front Desk / Sales | POS & Invoice Checkout (Services + Products) | `/front-desk/pos` | `HOA_DON`, `CHI_TIET_DICH_VU`, `CHI_TIET_SAN_PHAM`, `TON_KHO` |
| 9 | Front Desk / Sales | Manual Check-in / Check-out Desk | `/front-desk/checkin` | `CHECK_IN`, `DANG_KY_GOI` |
| 10 | Personal Trainer | PT Dashboard & Today's Sessions | `/trainer` | `LICH_HEN_PT`, `NHAN_VIEN` |
| 11 | Personal Trainer | Weekly Working Schedule | `/trainer/schedule` | `LICH_LAM_VIEC_PT` |
| 12 | Personal Trainer | Session History & Member Feedback | `/trainer/sessions` | `LICH_HEN_PT` |
| 13 | Branch Manager | Branch KPI & Revenue Overview | `/branch-manager` | `HOA_DON`, `CHECK_IN`, `mv_doanh_thu_thang_chinhanh` |
| 14 | Branch Manager | Branch Staff & Work History | `/branch-manager/staff` | `NHAN_VIEN`, `LICH_SU_CONG_TAC` |
| 15 | Branch Manager | Branch Inventory & Stock Transfers | `/branch-manager/inventory` | `TON_KHO`, `PHIEU_CHUYEN_KHO`, `CHI_TIET_PHIEU_CHUYEN_KHO` |
| 16 | Branch Manager | Branch Invoices & Cancellations | `/branch-manager/invoices` | `HOA_DON` |
| 17 | Headquarters | HQ Multi-Branch Executive Dashboard | `/hq` | `CHI_NHANH`, `mv_doanh_thu_thang_chinhanh`, `mv_thong_ke_checkin_thang` |
| 18 | Headquarters | Branch & Catalog Management (Plans, Products, Tiers) | `/hq/catalog` | `CHI_NHANH`, `GOI_DICH_VU`, `SAN_PHAM`, `HANG_HOI_VIEN` |
| 19 | Headquarters | Cross-Branch Transfer & Staff Audit | `/hq/operations` | `PHIEU_CHUYEN_KHO`, `LICH_SU_CONG_TAC` |
| 20 | Kiosk | Self-Service Check-in / Check-out Terminal | `/kiosk` | `CHECK_IN`, `HOI_VIEN`, `DANG_KY_GOI`, `CHI_NHANH` |

