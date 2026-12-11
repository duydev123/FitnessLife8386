# 14 — REQUIREMENTS COVERAGE MATRIX

| Nhóm yêu cầu | Trạng thái | Ghi chú |
|---|---|---|
| Authentication & RBAC (5 vai trò + Kiosk) | **PASS** (OAuth/SMTP **BLOCKED**) | Login, Register, Complete Profile, Refresh, Logout, Rate limit, IDOR fixes đều PASS |
| Membership Ranking (`UNRANKED`, `5M/15M/30M`) | **PASS** | `step11`, 15/15 `LEFT JOIN`, 10/10 boundary tests PASS |
| Member Portal (Overview, Memberships, Store, Payment, Invoices, PT, History) | **PASS** | Đầy đủ end-to-end |
| Kiosk Check-in/Check-out | **PASS** (Camera phần cứng giới hạn thiết bị) | `sp_checkin`/`sp_checkout`, `jsqr`, `409` conflict |
| Front Desk & POS | **PASS** | Members, POS, PT Board (`ScaffoldPage` đã gỡ) |
| Personal Trainer Portal | **PASS** | Appointments, Schedule, Ratings (`0`, `1` key fixed) |
| Branch Manager Portal | **PASS** | Dashboard, Invoices (`sp_huy_hoa_don` + `POST`), Inventory (`sp_*_phieu_chuyen_kho`), Member Care (`HV0001` key fixed) |
| Headquarters (HQ) | **PASS** | Overview + MV refresh (`200`), Catalog (`200`), HR Transfers (`5/5` `hq.test.ts`), Payroll |

