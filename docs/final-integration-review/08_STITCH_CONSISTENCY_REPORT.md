# 08 — STITCH CONSISTENCY REPORT

Đối chiếu giữa `client/src/styles/tokens.css`, `client/index.html`, các trang UI thực tế và `design/DESIGN_SYSTEM.md` + `docs/SHARED_UI_GUIDE.md` (Stitch Project `6787140678792170054`).

## 1. Sai lệch Design Tokens & Typography (`F-INT-10`, High)
| Token / Thuộc tính | `DESIGN_SYSTEM.md` / `SHARED_UI_GUIDE.md` | `client/src/styles/tokens.css` & `index.html` thực tế |
|---|---|---|
| Primary (`--fl-primary`) | `#242424` | `#18181b` |
| Canvas (`--fl-bg-canvas`) | `#FFFFFF` | `#f4f4f5` |
| Border (`--fl-border`) | `#E5E7EB` | `#dcdce0` |
| Text Primary / Muted | `#242424` / `#676B75` | `#0a0a0a` / `#52525b` |
| Danger (`--fl-danger`) | `#E40014` | `#b91c1c` |
| Font Family (`--fl-font-sans`) | `Inter` | `Be Vietnam Pro` |
| Sidebar / Header | `240px` / `64px` | `268px` / `68px` |
| `--fl-chart-gray` | `#777778` | Thiếu trong `tokens.css` |

## 2. Hardcoded Hex Colors & Layout Compliance (`F-INT-22`, Medium)
- Các trang Member (`MemberOverviewPage.tsx`, `MemberStorePage.tsx`, `MemberPtBookingPage.tsx`, `MemberCheckoutPage.tsx`, `MemberPaymentResultPage.tsx`, `MemberMockPaymentPage.tsx`) và Auth (`LoginPage.tsx`, `CompleteProfilePage.tsx`) còn hardcode màu `#242424`, `#E5E7EB`, `#676B75`, `#FAFAFA`, `#F3F4F6`, `#E40014`, `#F0FDF4`, `#166534` thay vì dùng `var(--fl-*)`.
- Toàn bộ 5 vai trò quản lý/hội viên đều dùng `DashboardLayout`, Kiosk dùng `KioskLayout`.

