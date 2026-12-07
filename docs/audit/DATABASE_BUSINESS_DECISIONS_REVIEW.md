# Business Decisions Review (`DEC-01` – `DEC-08`)

**Branch:** `fix/database-integration`  
**Status:** **PENDING TEAM APPROVAL** — No unapproved decisions have been implemented.

---

## DEC-01 — Official Check-in / Check-out Procedures
- **Business Problem:** Only benchmark-only `01_checkin_procedure.sql` exists; no official check-in/out workflow enforces opening hours or checkout timestamps.
- **Options:** (A) Backend TypeScript service transaction in `server/src/modules/checkin/` (`withTransaction`); (B) PostgreSQL stored procedure (`sp_checkin` / `sp_checkout`).
- **Recommended Option:** **Option A** (Backend service transaction).
- **Pros / Cons:** (+) Easier unit testing, error mapping, and auth/branch-scope integration; (–) Requires discipline so all entry points go through the API.
- **Affected Tables & Functions:** `CHECK_IN`, `CHI_NHANH`, `DANG_KY_GOI`, `HOI_VIEN`.
- **Required Constraints:** `CK_CI_ThoiGian` (`ThoiGianRa IS NULL OR ThoiGianRa >= ThoiGianVao`), `CHI_NHANH.TrangThai = 'Đang hoạt động'`, `CURRENT_TIME BETWEEN GioMoCua AND GioDongCua`.
- **Frontend / Backend Impact:** Enables Kiosk (`/kiosk`) and Front Desk (`/front-desk/checkin`).
- **Acceptance Criteria:** Check-in `< 50 ms`; invalid branch/hours/package rejected; check-out sets `ThoiGianRa`.

## DEC-02 — One-Open-Session Policy
- **Business Problem:** Without a guard, concurrent check-ins can create multiple open sessions (`ThoiGianRa IS NULL`) for the same member.
- **Options:** (A) Service-level `pg_advisory_xact_lock(hashtext(MaHoiVien))` + open-session check; (B) Partial unique index `UNIQUE (MaHoiVien) WHERE ThoiGianRa IS NULL` (note: incompatible with partitioned `CHECK_IN` unless partition key `ThoiGianVao` is included).
- **Recommended Option:** **Option A** (Advisory lock + `EXISTS` check in transaction, compatible with partitioned `CHECK_IN`).
- **Pros / Cons:** (+) Works seamlessly with `03_partition_check_in.sql`; (–) Requires all writers to use the official check-in service.
- **Affected Tables:** `CHECK_IN`.
- **Required Constraints:** Clean up stale open sessions; enforce 1 open row per `MaHoiVien`.
- **Frontend / Backend Impact:** Kiosk/Front Desk shows clear "Already checked in" state or offers Check-out.
- **Acceptance Criteria:** 2 concurrent check-in requests for the same member result in at most 1 open session.

## DEC-03 — Branch Capacity (`SucChua`)
- **Business Problem:** `CHI_NHANH` lacks `SucChua`; `04_branch_capacity_ref.sql` is a temporary benchmark table hardcoding `200`.
- **Options:** (A) `ALTER TABLE CHI_NHANH ADD COLUMN SucChua INTEGER NOT NULL DEFAULT 200 CHECK (SucChua > 0)`; (B) Store capacity in app config.
- **Recommended Option:** **Option A**.
- **Pros / Cons:** (+) Single source of truth in DB; (–) Requires schema migration.
- **Affected Tables:** `CHI_NHANH` (retires `HOANG_TEMP_SUC_CHUA_CHI_NHANH`).
- **Frontend / Backend Impact:** Front Desk, Branch Manager, and HQ occupancy widgets read `CHI_NHANH.SucChua`.
- **Acceptance Criteria:** `CHI_NHANH.SucChua > 0` enforced; occupancy % computed accurately.

## DEC-04 — Branch Membership Eligibility
- **Business Problem:** Unclear whether `DANG_KY_GOI` is valid at all branches (`all-access`) or restricted to purchase branch / tier.
- **Options:** (A) All-access across active branches; (B) Branch-restricted or tier-restricted (`HANG_HOI_VIEN` / `GOI_DICH_VU`).
- **Recommended Option:** **Option A** (unless business explicitly requires branch-locked plans).
- **Pros / Cons:** (+) Matches current `table.sql` schema with 0 extra columns; (–) If branch-locking is desired later, requires `MaChiNhanh` / `PhamVi` on `GOI_DICH_VU`.
- **Affected Tables:** `GOI_DICH_VU`, `HANG_HOI_VIEN`, `DANG_KY_GOI`.
- **Acceptance Criteria:** Check-in service enforces the approved rule consistently.

## DEC-05 — Inventory Deduction & Cancellation Restocking
- **Business Problem:** `CHI_TIET_SAN_PHAM` + paid `HOA_DON` does not currently deduct `TON_KHO.SoLuongTon`.
- **Options:** (A) Atomic `SELECT ... FOR UPDATE` deduction/restock inside backend `withTransaction`; (B) DB trigger on `HOA_DON` / `CHI_TIET_SAN_PHAM`.
- **Recommended Option:** **Option A** (Backend `withTransaction`).
- **Pros / Cons:** (+) Avoids trigger interference during bulk seed loads; clear `409 INSUFFICIENT_STOCK` API errors; (–) Direct SQL inserts bypass stock deduction.
- **Affected Tables:** `TON_KHO`, `CHI_TIET_SAN_PHAM`, `HOA_DON`.
- **Required Constraints:** `TON_KHO.SoLuongTon >= 0`.
- **Frontend / Backend Impact:** Front Desk POS (`/front-desk/pos`) and Branch Manager Invoices (`/branch-manager/invoices`).
- **Acceptance Criteria:** Selling 3 units deducts 3 from `TON_KHO`; insufficient stock aborts invoice; cancelling paid invoice restores stock.

## DEC-06 — Stock Transfer State Transitions
- **Business Problem:** `PHIEU_CHUYEN_KHO` has status values `'Chờ duyệt'`, `'Đang chuyển'`, `'Hoàn thành'`, `'Hủy'`, but no logic moves `TON_KHO` between branches.
- **Options:** (A) Backend state-machine transaction in `server/src/modules/inventory/`; (B) DB trigger on `PHIEU_CHUYEN_KHO`.
- **Recommended Option:** **Option A**.
- **Affected Tables:** `PHIEU_CHUYEN_KHO`, `CHI_TIET_PHIEU_CHUYEN_KHO`, `TON_KHO`.
- **Required Constraints:** `CK_PCK_KhacChiNhanh`, `TON_KHO.SoLuongTon >= 0`.
- **Acceptance Criteria:** Invalid state transitions rejected; `'Hoàn thành'` atomically decrements source `TON_KHO` and increments destination `TON_KHO`.

## DEC-07 — Authentication Schema & Google OAuth
- **Business Problem:** `HOI_VIEN` and `NHAN_VIEN` have no credentials, OAuth links, verification/reset tokens, or `headquarters`/`kiosk` roles.
- **Options:** (A) Dedicated auth tables (`TAI_KHOAN`, `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, `THIET_BI_KIOSK`) per `docs/AUTH_SCHEMA_PROPOSAL.md`; (B) Add password columns directly to `HOI_VIEN` and `NHAN_VIEN`.
- **Recommended Option:** **Option A**.
- **Pros / Cons:** (+) Preserves domain tables, supports Google OAuth, walk-in member linking, and Kiosk device auth; (–) Adds 4 new tables.
- **Affected Tables:** New auth tables referencing `HOI_VIEN`, `NHAN_VIEN`, `CHI_NHANH`.
- **Acceptance Criteria:** All 7 states of Unified Authentication (`/login`) and Kiosk device login work end-to-end.

## DEC-08 — UI-Driven Database Fields
- **Business Problem:** Stitch exports are not yet in `design/stitch/*`, so optional display fields (`AnhDaiDien`, `MoTa`, `HinhAnh`, `ChuyenMon`) may be needed later.
- **Options:** (A) Defer optional UI fields until Stitch exports are reviewed; (B) Pre-add speculative columns now.
- **Recommended Option:** **Option A**.
- **Affected Tables:** `HOI_VIEN`, `GOI_DICH_VU`, `SAN_PHAM`, `NHAN_VIEN`.
- **Acceptance Criteria:** Any new display columns are added only after Stitch export review.

