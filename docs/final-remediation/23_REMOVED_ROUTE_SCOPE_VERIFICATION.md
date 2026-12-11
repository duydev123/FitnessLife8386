# 23 — Removed Route & Scope Verification Report (TASK 2)

**Branch:** `integration/final-system-review` (baseline `4faa7c3`)  
**Status:** **VERIFIED OUT OF SCOPE & CLEANED**

## 1. Routes Audited
1. `/front-desk/checkin`
2. `/branch-manager/staff`

## 2. Canonical Requirement & Stitch Inventory Evidence
- `design/SCREEN_INVENTORY.md`:
  - **Front Desk** has exactly 3 canonical screens: `frontdesk-pos` (`/front-desk`), `frontdesk-members` (`/front-desk/members`), and `frontdesk-invoices` (`/front-desk/invoices`). No `frontdesk-checkin` screen exists; physical check-in/check-out is handled by **Kiosk** (`kiosk-checkin`, `/kiosk`) per user decision **UIDEC-08**.
  - **Branch Manager** has exactly 4 canonical screens: `branch-overview` (`/branch-manager`), `branch-inventory` (`/branch-manager/inventory`), `branch-pt-operations` (`/branch-manager/pt`), and `branch-approvals` (`/branch-manager/approvals`). No `branch-staff` screen exists; HR & staff transfers are centralized under **Headquarters** (`hq-hr-transfers`, `/hq/hr`) per user decision **UIDEC-06**.

## 3. Code & Navigation Cleanup
- `client/src/app/router.tsx`: Confirmed `/front-desk/checkin` and `/branch-manager/staff` are not registered.
- `client/src/components/layout/Breadcrumb.tsx`: Removed dead `checkin` and `staff` breadcrumb label mappings.
- `client/src/config/permissions.ts`: Removed dead `front_desk:checkin` and `branch:staff` permission entries.
- Verified with `client` `oxlint` (0 warnings/errors), `tsc -b --noEmit`, `vitest run` (33/33 PASS), and `vite build` (PASS).

