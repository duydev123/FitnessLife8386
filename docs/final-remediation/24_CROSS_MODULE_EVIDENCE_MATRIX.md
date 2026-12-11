# 24 — Cross-Module Business Acceptance Evidence Matrix (TASK 5)

**Environment:** Live Express (`http://127.0.0.1:4000/api/v1`) + PostgreSQL 16 (`fitnesslife_dev`)  
**Execution:** Post-remediation live verification against real database & stored procedures.

| Flow | Scope | Actions Tested | Live API & DB Assertions | Status |
|---|---|---|---|---|
| **Flow 1** | Member Portal + Persistent Idempotency + Payment + Cancel | `GET /member-portal/overview`, `GET /member-portal/store/catalog`, `POST /member-portal/store/checkout` (with `idempotencyKey`), replay, conflict (`409`), `POST /member-portal/store/payment-callback` (`PAID`), `POST /invoices/:id/cancel` | `CHECKOUT_IDEMPOTENCY` persisted in DB; replay returned identical `maHoaDon`; payload mismatch returned `409`; `HOA_DON.TrangThai` transitioned to `Đã thanh toán`; `sp_huy_hoa_don` atomically reverted `HOI_VIEN.TongChiTieuNam` | **PASS** |
| **Flow 2** | PT Appointments, IDOR & Branch Scope | `GET /pt/appointments?branchId=CN01`, `POST /pt/appointments` (Member attempting booking for `HV0002`), `GET /pt/stats?branchId=CN02` (CN01 Manager) | Trainer CN01 list `200`; cross-member IDOR blocked `403`; cross-branch stats blocked `403` | **PASS** |
| **Flow 3** | Front Desk POS & Invoices + Branch Scope | `GET /invoices?branchId=CN01&limit=5`, `GET /invoices?branchId=CN02` (CN01 Front Desk), `POST /invoices/:id/cancel` | CN01 `200`; CN02 blocked `403`; `sp_huy_hoa_don` atomic cancellation verified | **PASS** |
| **Flow 4** | Inventory Transfers (Least-Privilege + SPs) | `POST /inventory/transfers` (`CN01 -> CN02`), `POST /inventory/transfers/:id/review` (`REJECT`) | Fixed `FOR UPDATE` (`42501`) on `TON_KHO`/`PHIEU_CHUYEN_KHO` and `staffId` FK in `inventory.controller.ts`; created & rejected atomically via `sp_tao_phieu_chuyen_kho` & `sp_huy_phieu_chuyen_kho` | **PASS** |
| **Flow 5** | HQ HR & Dynamic Payroll/Commission | `GET /hq/staff?limit=5`, `GET /hq/payroll`, non-HQ `GET /hq/payroll` (Branch Manager) | HQ `200`; Branch Manager blocked `403` | **PASS** |
| **Flow 6** | HQ Overview, Catalog Tiers & MV Refresh | `GET /hq/overview`, `GET /hq/tiers`, `POST /hq/overview/refresh` | `200 OK`; Materialized Views refreshed via `sp_hq_refresh_reporting_views` | **PASS** |
| **Flow 7** | 5-Role RBAC & Kiosk Device Security | `POST /auth/kiosk-login` (invalid secret), `GET /checkin/occupancy/CN01` (Kiosk JWT) | Invalid kiosk secret `401`; occupancy `200` with PII minimized (zero `passwordHash` exposure) | **PASS** |

