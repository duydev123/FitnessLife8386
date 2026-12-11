# 06 — API COMPATIBILITY MATRIX

| Frontend API Call | Backend Route | Khớp Method/Path | Trạng thái | Finding ID |
|---|---|---|---|---|
| `invoicesApi.cancel`: `PATCH /invoices/:id/cancel` (`client/src/features/invoices/invoices.api.ts:18-20`) | `POST /api/v1/invoices/:id/cancel` (`server/src/modules/invoices/invoices.routes.ts:33-38`) | **KHÔNG KHỚP** (`PATCH` vs `POST`) | **FAIL (404)** | F-INT-01 |
| `hqApi.*`: `/reports/hq/overview`, `/reports/hq/overview/refresh`, `/hq/catalog/summary`, `/hq/branches*`, `/hq/packages*`, `/hq/products*`, `/hq/tiers*`, `/hq/staff*`, `/hq/payroll*` | `hq.routes.ts`, `reports.routes.ts` | Khớp | **PASS** (chạy thực tế 500/403 do thiếu `step12` + `hqPool` trên `fitnesslife_dev`) | F-INT-07 |
| `dashboardApi.*`, `inventoryApi.*`, `memberCareApi.*`, `invoicesApi.list`/`get` | `dashboard.routes.ts`, `inventory.routes.ts`, `member-care.routes.ts`, `invoices.routes.ts` | Khớp | **PASS** | — |
| `frontDeskApi.*`: `/members*`, `/memberships/pos-catalog`, `/memberships/pos-checkout`, `/pt/branch-board`, `/pt/appointments*` | `members.routes.ts`, `memberships.routes.ts`, `pt.routes.ts` | Khớp | **PASS** | — |
| `ptApi.*`: `/pt/schedules*`, `/pt/appointments*`, `/pt/stats` | `pt.routes.ts` | Khớp | **PASS** | — |
| `memberPortalApi.*`: `/member-portal/*` | `member-portal.routes.ts` | Khớp | **PASS** | — |
| `authApi.*`, `checkinApi.*` | `auth.routes.ts`, `checkin.routes.ts`, `branches.routes.ts` | Khớp | **PASS** | — |

