# API Conventions (`/api/v1`)

## 1. Base URL & Versioning
All backend endpoints are mounted under `/api/v1`.

## 2. Standard Response Envelope
Success responses:
```json
{
  "success": true,
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}
```

Error responses:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable error summary",
    "details": []
  }
}
```

## 3. Authentication & Scoping
- `Authorization: Bearer <token>` header required for all protected routes.
- `req.user` contains `{ userId, role, branchId }`.
- Branch-scoped roles (`front_desk`, `personal_trainer`, `branch_manager`, `kiosk`) are restricted to their assigned `branchId` (`MaChiNhanh`) by `requireBranchScope`.
- `headquarters` has cross-branch read/write access.

## 4. Module Endpoints (Scaffolded)
| Module | Base Path | Responsibility |
|---|---|---|
| Health | `/api/v1/health` | Service & DB connectivity check |
| Auth | `/api/v1/auth` | Login, current user profile, token refresh |
| Branches | `/api/v1/branches` | Branch directory & capacity/status |
| Members | `/api/v1/members` | Member registration, lookup, tier info |
| Memberships | `/api/v1/memberships` | Service packages (`GOI_DICH_VU`) & subscriptions (`DANG_KY_GOI`) |
| Invoices | `/api/v1/invoices` | POS billing (`HOA_DON`) & cancellations |
| Check-in | `/api/v1/checkin` | Kiosk/desk check-in, check-out, occupancy |
| PT | `/api/v1/pt` | PT schedules (`LICH_LAM_VIEC_PT`) & bookings (`LICH_HEN_PT`) |
| Inventory | `/api/v1/inventory` | Products, branch stock (`TON_KHO`), transfers (`PHIEU_CHUYEN_KHO`) |
| Reports | `/api/v1/reports` | Materialized view analytics (`mv_*`) |

