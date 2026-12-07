# UI Interaction Specifications

## 1. Layout Shell (`DashboardLayout`)
- **Sidebar**: Fixed left navigation (`260px` expanded, `76px` collapsed). Displays only navigation items permitted for the active user role (`config/navigation.ts` + `config/permissions.ts`).
- **Header**: `64px` sticky top bar showing active branch context (`MaChiNhanh` / `TenChiNhanh`), role badge, user profile summary, and sign-out action.
- **Breadcrumb**: Auto-generated or route-configured trail directly above the page header so users can orient themselves across nested workflows.
- **KioskLayout**: Distraction-free full-screen shell without Sidebar/Breadcrumb. Includes a subtle branch indicator and lock/exit trigger for staff.

## 2. Reusable Component Behaviors

### `DataTable`
- Supports typed column definitions, server-side or client-side sorting, pagination, empty states, and loading skeletons.
- Numeric columns (VND currency, counts, percentages) must right-align and use `tabular-nums`.

### `Modal` & `Drawer`
- **Modal**: Used for focused confirmations (invoice cancellation with required `LyDoHuy`, check-in override, quick-create forms). Closes on `Escape` or backdrop click unless locked during submission.
- **Drawer**: Slide-over right panel (`420px`–`640px`) for detail inspection (member profile, invoice line items, stock transfer details) without losing table scroll position.

### `Calendar`
- Supports day/week views for `LICH_LAM_VIEC_PT` (working hours by `ThuTrongTuan` 2–8) and `LICH_HEN_PT` (1-1 PT bookings with `BatDau` / `KetThuc` conflict highlighting).

### `Form` Controls
- Inline validation messages aligned with backend Zod schemas and PostgreSQL `CHECK` constraints (e.g., 10–11 digit phone `^0[0-9]{9,10}$`, 12-digit `CCCD`, `GioKetThuc > GioBatDau`).

### `Chart`
- Lightweight wrapper for KPI trends (monthly check-ins, branch revenue, occupancy vs. capacity) with accessible tooltips and responsive container sizing.

## 3. Accessibility & Feedback
- Every async mutation disables its submit button and shows a loading indicator to prevent double submission (especially POS checkout, Kiosk check-in, and Authentication state transitions).
- Error states map API `code` / `message` into clear, non-technical feedback banners.
- The unified Authentication screen (`/login`) transitions smoothly between `Login`, `Registration`, `Email verification`, `Forgot password`, `Reset password`, `Complete member profile`, and `Google OAuth and account linking` states.

