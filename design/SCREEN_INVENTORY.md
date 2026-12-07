# Screen Inventory (20 Operational Screens — Unified Authentication)

> **Phase 1.3 Status:** All 20 operational screens are **planned / scaffolded** only (`ScaffoldPage` placeholders). No business screen implementation has started.
> **Authentication UI Direction:** Authentication is **one unified Authentication screen** (`/login`) with 7 interactive states—not 7 separate Stitch screens.
> **Stitch References:** Preserved in [stitch-references.md](./stitch-references.md); `design/stitch/*` directories are prepared and awaiting actual Stitch exports.

## Unified Authentication Screen (Screen #1)
- **Main Screen**: Unified Authentication (`/login`)
- **Interactive States**:
  1. `Login` (Email/password for Member/Staff + Kiosk device entry)
  2. `Registration` (Public member registration)
  3. `Email verification` (Token verification & resend state)
  4. `Forgot password` (Password reset email request)
  5. `Reset password` (New password entry with single-use token)
  6. `Complete member profile` (Post-OAuth / first-time `HOI_VIEN` profile completion)
  7. `Google OAuth and account linking` (Google sign-in & linking existing walk-in `HOI_VIEN` account)

---

## 20 Planned Operational Screens (5 Roles + Kiosk)

| # | Role / Area | Main Screen | Route | Tabs / Sub-views | Dialogs / Drawers | Interaction States |
|---|---|---|---|---|---|---|
| 1 | Auth | Unified Authentication | `/login` | Member / Staff / Kiosk tabs | Terms & Privacy modal, Link-account confirmation modal | Login, Registration, Email verification, Forgot password, Reset password, Complete member profile, Google OAuth & account linking |
| 2 | Member | Member Overview | `/member` | Tier & Points summary | Tier benefit drawer | Loading, Active plan, Expired plan |
| 3 | Member | Membership Plans | `/member/plans` | Gym / Yoga / PT / Spa tabs | Package checkout confirmation modal | Loading, Empty catalog, Checkout pending, Error |
| 4 | Member | PT Booking | `/member/pt-booking` | Calendar / Trainer list tabs | Booking confirmation modal | Loading, Slot available, Overbooking conflict, Success |
| 5 | Member | Check-in & Invoices | `/member/history` | Check-ins / Invoices tabs | Invoice line-item drawer | Loading, Empty history, Filter applied |
| 6 | Front Desk | Reception Overview | `/front-desk` | Live Occupancy / Recent Check-ins | Quick check-in modal | Loading, Normal capacity, Near capacity |
| 7 | Front Desk | Member Registration & Lookup | `/front-desk/members` | Directory / Register form | Member detail drawer | Searching, Empty result, Validation error, Created |
| 8 | Front Desk | POS Checkout | `/front-desk/pos` | Packages / Products tabs | Payment confirmation modal, Receipt drawer | Empty cart, Stock insufficient, Discount applied, Paid |
| 9 | Front Desk | Manual Check-in / Out | `/front-desk/checkin` | Check-in / Check-out tabs | Override/eligibility modal | Valid membership, Expired/Inactive, Checked out |
| 10 | Personal Trainer | PT Dashboard | `/trainer` | Today's sessions | Session detail drawer | Loading, No sessions today, Upcoming/Completed |
| 11 | Personal Trainer | Weekly Schedule | `/trainer/schedule` | Mon–Sun (`ThuTrongTuan` 2–8) | Add/edit shift modal | Loading, Shift conflict (`GioKetThuc > GioBatDau`), Saved |
| 12 | Personal Trainer | Sessions & Feedback | `/trainer/sessions` | Completed / Cancelled tabs | Member rating & comment drawer | Loading, Empty, Rated (1–5 stars) |
| 13 | Branch Manager | Branch KPIs | `/branch-manager` | Revenue / Check-ins charts | KPI breakdown drawer | Loading, Chart empty, Data loaded |
| 14 | Branch Manager | Staff & Work History | `/branch-manager/staff` | Active Staff / Work History (`LICH_SU_CONG_TAC`) | Staff transfer/assignment drawer | Loading, Overlap conflict, Updated |
| 15 | Branch Manager | Inventory & Transfers | `/branch-manager/inventory` | Branch Stock (`TON_KHO`) / Transfer Slips | Create transfer modal, Slip detail drawer | Low stock warning, Transfer pending/completed |
| 16 | Branch Manager | Branch Invoices | `/branch-manager/invoices` | All / Paid / Cancelled tabs | Cancel invoice modal (`LyDoHuy` required), Detail drawer | Loading, Cancel validation, Cancelled |
| 17 | Headquarters | HQ Executive Dashboard | `/hq` | Branch Comparison / Monthly Trends | Branch drill-down drawer | Loading, Multi-branch loaded |
| 18 | Headquarters | Branches & Catalog | `/hq/catalog` | Branches / Packages / Products / Tiers tabs | Create/edit entity modal | Loading, Duplicate code/name error, Saved |
| 19 | Headquarters | Cross-Branch Operations | `/hq/operations` | Stock Transfers / Staff Mobility tabs | Approval/audit drawer | Loading, Empty queue, Approved/Rejected |
| 20 | Kiosk | Self-Service Check-in Terminal | `/kiosk` | Single touch-first terminal view | Auto-dismissing status modal | Ready, Scanning, Check-in OK (<50ms), Check-out OK, Denied |
