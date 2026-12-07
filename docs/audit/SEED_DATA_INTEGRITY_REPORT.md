# Seed Data Integrity Report

**Audit Branch:** `audit/database-integration` (`origin/main` `85d3b15`)  
**Script:** `database/step4_seed_data.py`  
**Runtime Environment:** Isolated Docker `postgres:16` (`PostgreSQL 16.16`)

---

## 1. Execution Result
- **Default Container Timezone (`UTC`)**: **FAIL** — `psycopg2.errors.CheckViolation: new row for relation "hoa_don" violates check constraint "hoa_don_ngaylap_check"` on `HD01512` (`2026-12-07 17:22:30` generated from host `UTC+7` clock > container `UTC` `CURRENT_TIMESTAMP`).
- **With DB Timezone Aligned (`Asia/Ho_Chi_Minh`)**: **PASS** — 779,509 rows loaded across all 17 tables in 19s.

## 2. Verified Row Counts & Integrity Checks
| Criterion | Observed Result | Status |
|---|---|---|
| Total rows across 17 tables | `779,509` (`HOI_VIEN`: 75,000; `HOA_DON`: 80,000; `CHECK_IN`: 350,000; `LICH_HEN_PT`: 75,000) | **PASS** |
| All foreign key constraints | Loaded with FKs active, 0 violations | **PASS** |
| Overlapping PT appointments (non-cancelled) | `0` | **PASS** |
| Overlapping `CHECK_IN` sessions (same member) | **`42,898` overlapping pairs** | **FAIL** |
| Open `CHECK_IN` sessions (`ThoiGianRa IS NULL`) | **`17,677` open sessions** | **WARN** |
| Invoice `TongTien` vs line items | `0` mismatches | **PASS** |
| `HOI_VIEN.TongChiTieuNam` vs current-year paid `HOA_DON` | `0` mismatches | **PASS** |
| Negative inventory (`TON_KHO.SoLuongTon < 0`) | `0` | **PASS** |
| Overlapping `LICH_SU_CONG_TAC` | `0` | **PASS** |
| `GOI_DICH_VU.SoBuoiPT` & `DANG_KY_GOI.SoBuoiConLai` | Not populated by `step4_seed_data.py` (default `NULL` / `0`) | **FAIL** (`DB-06`) |
| `step3_hoadon_hang.sql` + `step3_vd02_vd05.sql` post-seed compatibility | Applied cleanly over all 779,509 rows (`ex_lichhenpt_overbooking` built on 75,000 rows) | **PASS** |
