# 12 — RESPONSIVE TEST REPORT

Kiểm thử thực tế trên trình duyệt tại `320×568` (mobile), `768×1024` (tablet), `1440×900` (desktop), `1920×1080` (large desktop), kết hợp với kết quả 9 viewports trước đó cho Member Portal & Kiosk:

| Màn hình / Thành phần | `320×568` | `768×1024` | `1440×900` & `1920×1080` | Finding ID |
|---|---|---|---|---|
| **Mobile Sidebar Drawer** | **PASS** — mở/đóng sạch, nền đặc, không tràn | **PASS** | **PASS** | — |
| **Member Portal & Kiosk** (6 màn hình) | **PASS** | **PASS** | **PASS** | — |
| **Branch Manager Dashboard** (`/branch-manager`) | **PASS** | **PASS** | **PASS** | — |
| **Branch Manager Member Care** (`/branch-manager/member-care`) | **FAIL** — Tiêu đề `Vận hành & chăm sóc hội viên` và header pills (`CN01` + role) tràn ngang `> 320px` | **PASS** | **PASS** | F-INT-11 |
| **Headquarters Overview** (`/hq`) | **FAIL** — Heading `Tổng quan toàn hệ thống`, subtitle và header pills tràn ngang `> 320px` | **PASS** | **PASS** | F-INT-11 |

