# Database Architecture & Preservation Policy

## 1. Existing Schema (`database/table.sql`)
The core schema defines 17 tables:
- **Membership & Customers**: `HANG_HOI_VIEN`, `HOI_VIEN`, `DANG_KY_GOI`
- **Organization & Staff**: `CHI_NHANH`, `NHAN_VIEN`, `LICH_SU_CONG_TAC`
- **Catalog & Inventory**: `GOI_DICH_VU`, `SAN_PHAM`, `TON_KHO`, `PHIEU_CHUYEN_KHO`, `CHI_TIET_PHIEU_CHUYEN_KHO`
- **Billing**: `HOA_DON`, `CHI_TIET_SAN_PHAM`, `CHI_TIET_DICH_VU`
- **Personal Training**: `LICH_LAM_VIEC_PT`, `LICH_HEN_PT`
- **Access Control**: `CHECK_IN`

## 2. Preserved Optimization & Benchmark Artifacts
All existing database artifacts are preserved untouched:
- `database/step5_optimization/`:
  - `01_index_inventory.sql` & `02_create_indexes.sql` (5 partial/covering B-tree indexes)
  - `03_partition_check_in.sql` (monthly range partitioning of `CHECK_IN` + `CHECK_IN_GLOBAL_ID` uniqueness trigger)
  - `05_reporting_views.sql` & `06_refresh_summary.sql` (`mv_thong_ke_checkin_thang`, `mv_doanh_thu_thang_chinhanh`)
  - `07_partition_maintenance.sql` & `08_rollback.sql`
- `database/step6_benchmark/`: Queries `Q01`–`Q08`, Python runners, execution plans, results, and charts.
- `database/hoang_docs/` & `database/hoang_dependencies/`: Audit reports, integration notes, and benchmark-only helper functions.

## 3. Integration Rules for Backend Repositories
1. **No duplicate triggers or functions**: Backend services call existing PostgreSQL functions/triggers or execute parameterized SQL against `table.sql` tables and `step5_optimization` materialized views.
2. **No schema modifications in `server/`**: Any future schema changes must be coordinated via `database/` SQL scripts after branch integration (`feat/huy-physical-db`, `feat/hoang-optimization-benchmark`).
3. **Constraint alignment**: Backend Zod schemas mirror PostgreSQL `CHECK` constraints (phone regex, 12-digit `CCCD`, `GioKetThuc > GioBatDau`, `ThanhTien = TongTien - GiamGia`, cancellation requiring `NgayHuy` and `LyDoHuy`).

## 4. Confirmed Membership Ranking Policy (`step11_membership_ranking_policy.sql`)
- `HOI_VIEN.MaHang` is `NULL DEFAULT NULL` (`UNRANKED` / `Chưa xếp hạng`, `0%` discount).
- `HANG_HOI_VIEN` stores only ranked tiers (`SILVER`: `5,000,000 VND` / `5%`, `GOLD`: `15,000,000 VND` / `10%`, `PLATINUM`: `30,000,000 VND` / `15%`).
- `fn_xet_hang_hoivien(NUMERIC)` returns `NULL` when spending is below the lowest threshold (`< 5,000,000 VND`) with no fallback to `SILVER`.
- `100,000 VND` paid = `1` loyalty point; tier upgrades apply to subsequent transactions; invoice cancellations revoke spending/points and re-evaluate tier; year rollover (`fn_dong_bo_tong_chi_tieu_nam`) preserves existing ranks without bulk-downgrading.

