# Database Integration Findings

**Audit Branch:** `audit/database-integration` (`origin/main` `85d3b15`)  
**Verification:** Reproduced and confirmed on isolated Docker `postgres:16` (`PostgreSQL 16.16`).

---

## DB-01 — PT Package Activation & `SoBuoiConLai` Initialization Gap [CONFIRMED]
- **Severity:** **High**
- **File & Line:** `database/step3_hoadon_hang.sql#L291-L323` vs `database/step3_vd02_vd05.sql#L5-L7`, `#L127-L140`
- **Reproducible Evidence:** Paid `HD_DB01` containing 12-session `G_PT12`. `DK_DB01` transitioned to `'Đang hiệu lực'` with **`SoBuoiConLai = 0`**, causing `sp_dat_lich_hen_pt('LH_DB01', ...)` to fail with: `Hội viên HV001 không có gói PT 1-1 còn buổi trong thời gian này`.
- **Impact:** Any `PT 1-1` package purchased via `HOA_DON` cannot be booked.
- **Proposed Fix:** In `fn_kich_hoat_dangkygoi_sau_thanh_toan()`, fetch `SoBuoiPT` from `GOI_DICH_VU` and set `SoBuoiConLai = COALESCE(v_so_buoi_pt, 0)` when transitioning `'Chờ thanh toán' -> 'Đang hiệu lực'`.
- **Suggested Owner:** Huy + Khánh
- **Acceptance Criteria:** Paying a 12-session PT invoice sets `SoBuoiConLai = 12`; `sp_dat_lich_hen_pt` succeeds; repeated updates to the paid invoice do not reset `SoBuoiConLai`.

---

## DB-02 — Annual Spending (`TongChiTieuNam`) Year Filtering Gap [CONFIRMED]
- **Severity:** **Medium**
- **File & Line:** `database/step3_hoadon_hang.sql#L220-L265`
- **Reproducible Evidence:** Inserted a `2024-06-15` paid invoice of `12,000,000` for `HV002`; `HOI_VIEN` updated from `(5000000.00, 50, 'SILVER')` to `(17000000.00, 170, 'GOLD')` in 2026.
- **Impact:** Historical invoices inflate current-year `TongChiTieuNam` and trigger premature tier upgrades.
- **Proposed Fix:** Guard `TongChiTieuNam` updates with `EXTRACT(YEAR FROM NEW.NgayLap) = EXTRACT(YEAR FROM CURRENT_DATE)` and document annual rollover rules.
- **Suggested Owner:** Huy
- **Acceptance Criteria:** Prior-year invoices do not modify current-year `TongChiTieuNam`.

---

## DB-03 — Authentication Schema & Role Coverage Gap [CONFIRMED]
- **Severity:** **Critical (Backend Blocker)**
- **File & Line:** `database/table.sql#L8-L21`, `#L35-L49`, `docs/AUTH_SCHEMA_PROPOSAL.md`
- **Evidence:** `HOI_VIEN` and `NHAN_VIEN` lack credential/OAuth/token columns; `NHAN_VIEN.LoaiNhanVien` excludes `headquarters` and `kiosk` devices.
- **Proposed Fix:** Approve and migrate `TAI_KHOAN`, `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, and `THIET_BI_KIOSK` (`docs/AUTH_SCHEMA_PROPOSAL.md`).
- **Suggested Owner:** Duy + Backend/DB Team
- **Acceptance Criteria:** All 5 roles + Kiosk devices authenticate without mutating `HOI_VIEN`/`NHAN_VIEN` domain columns.

---

## DB-04 — Missing Official Branch Capacity (`CHI_NHANH.SucChua`) [CONFIRMED]
- **Severity:** **Medium**
- **File & Line:** `database/table.sql#L23-L33` vs `database/hoang_dependencies/temporary_functions/04_branch_capacity_ref.sql`
- **Evidence:** `CHI_NHANH` has no `SucChua` column; `04_branch_capacity_ref.sql` is a benchmark-only table hardcoding `200`.
- **Proposed Fix:** Add `SucChua INTEGER NOT NULL DEFAULT 200 CHECK (SucChua > 0)` to `CHI_NHANH`.
- **Suggested Owner:** Duy + Hoàng
- **Acceptance Criteria:** Occupancy endpoints read `CHI_NHANH.SucChua`.

---

## DB-05 — Missing Official Check-in / Check-out Logic & Duplicate Session Guard [CONFIRMED]
- **Severity:** **High**
- **File & Line:** `database/table.sql#L216-L227` vs `database/hoang_dependencies/temporary_functions/01_checkin_procedure.sql`
- **Evidence:** `01_checkin_procedure.sql` is benchmark-only and omits opening-hours checks, check-out logic, and duplicate open-session guards. Additionally, `step4_seed_data.py` generated **17,677** open sessions (`ThoiGianRa IS NULL`) and **42,898** overlapping check-in pairs for the same member.
- **Proposed Fix:** Implement official check-in/check-out service transaction in `server/src/modules/checkin/` with opening-hours validation and a partial unique index `UNIQUE (MaHoiVien) WHERE ThoiGianRa IS NULL` (after cleaning/closing historical open seed sessions).
- **Suggested Owner:** Backend + DB Team
- **Acceptance Criteria:** Concurrent check-ins cannot create duplicate open sessions; check-out closes open session cleanly.

---

## DB-06 — Seed Script Timezone & Schema Compatibility (`step4_seed_data.py`) [CONFIRMED]
- **Severity:** **Medium**
- **File & Line:** `database/step4_seed_data.py#L27-L29`, `#L158`, `#L402`, `#L461`
- **Reproducible Evidence:**
  1. Fails under default UTC PostgreSQL (`CheckViolation: hoa_don_ngaylap_check`) because `step4_seed_data.py` uses naive local Windows `datetime.now()` (`UTC+7`).
  2. Omits `GOI_DICH_VU.SoBuoiPT` and `DANG_KY_GOI.SoBuoiConLai`.
  3. Generates 42,898 overlapping `CHECK_IN` sessions for the same member.
- **Proposed Fix:** Use UTC-aware timestamps (or `CURRENT_TIMESTAMP`-safe offsets), populate `SoBuoiPT`/`SoBuoiConLai`, and prevent overlapping `CHECK_IN` intervals per member.
- **Suggested Owner:** Huy + Khánh
- **Acceptance Criteria:** `step4_seed_data.py` succeeds on UTC PostgreSQL and passes all integrity checks.

---

## DB-07 — `01_index_inventory.sql` Ambiguous `schemaname` Column [CONFIRMED]
- **Severity:** **Low**
- **File & Line:** `database/step5_optimization/01_index_inventory.sql#L2-L15`
- **Reproducible Evidence:** `ERROR: column reference "schemaname" is ambiguous` when executed with `ON_ERROR_STOP=1`.
- **Proposed Fix:** Qualify `i.schemaname` in `SELECT` and `ORDER BY`.
- **Suggested Owner:** Hoàng
- **Acceptance Criteria:** `01_index_inventory.sql` runs with `ON_ERROR_STOP=1` and exit code `0`.
