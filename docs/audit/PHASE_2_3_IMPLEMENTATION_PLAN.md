# Phase 2.3 Implementation Plan (Proposed — Pending Approval)

> **Status:** PLANNING ONLY — Phase 2.3 has **NOT** been implemented. Requires explicit team sign-off on `DEC-01` through `DEC-08`.

---

## 1. Compatibility, Concurrency & Migration Analysis of Proposed Decisions

| Decision | Proposed Approach | Compatibility & Concurrency Analysis | Migration Dependencies |
|---|---|---|---|
| **DEC-01** | PostgreSQL stored procedures (`sp_checkin`, `sp_checkout`) | Must enforce `CHI_NHANH.TrangThai = 'Đang hoạt động'`, `CURRENT_TIME BETWEEN GioMoCua AND GioDongCua`, and valid `DANG_KY_GOI`. Replaces temporary `01_checkin_procedure.sql`. | Depends on `DEC-02`, `DEC-04`, and `CHECK_IN` partition compatibility (`03_partition_check_in.sql`). |
| **DEC-02** | DB-level active-session registry (`CHECK_IN_ACTIVE` table with `MaHoiVien PRIMARY KEY` + transactional sync) | **Critical Partition Insight:** Because `03_partition_check_in.sql` partitions `CHECK_IN` by `ThoiGianVao`, PostgreSQL cannot create a `UNIQUE (MaHoiVien) WHERE ThoiGianRa IS NULL` index on `CHECK_IN` without `ThoiGianVao`. A dedicated `CHECK_IN_ACTIVE(MaHoiVien PK, MaCheckIn, MaChiNhanh, ThoiGianVao)` registry table synced atomically inside `sp_checkin` / `sp_checkout` (and `CHECK_IN` triggers) enforces **1 open session per member** at the physical DB level under high concurrency (`< 50 ms`) and works seamlessly with partitioning! | Requires cleaning/closing stale open sessions before backfilling `CHECK_IN_ACTIVE`. |
| **DEC-03** | `CHI_NHANH.SucChua INTEGER NOT NULL DEFAULT 200 CHECK (SucChua > 0)` | Retires temporary `HOANG_TEMP_SUC_CHUA_CHI_NHANH`. Fully backward-compatible with `table.sql`. | Must run before `05_reporting_views.sql` or occupancy APIs. |
| **DEC-04** | All-access membership across active branches | Zero schema changes needed on `GOI_DICH_VU` or `DANG_KY_GOI`; `sp_checkin` checks any active `DANG_KY_GOI` for `MaHoiVien`. | None. |
| **DEC-05** | Atomic PostgreSQL procedures for invoice payment, `TON_KHO` deduction, and cancellation restocking | Lock `TON_KHO` rows in deterministic `(MaSanPham, MaChiNhanh)` order (`FOR UPDATE`) to avoid deadlocks; deduct on payment, restock on `'Đã hủy'`; respects `REV-02` paid-invoice immutability. | Depends on `step3_hoadon_hang.sql` triggers (`trg_hd_bao_ve_da_thanh_toan`, `trg_hd_capnhat_diem_hang`). |
| **DEC-06** | Atomic PostgreSQL stock transfer procedures (`Chờ duyệt -> Đang chuyển -> Hoàn thành/Hủy`) | Deduct source `TON_KHO` on dispatch (`'Đang chuyển'`) with `FOR UPDATE`; credit destination `TON_KHO` (upsert) on `'Hoàn thành'`; restore source `TON_KHO` if `'Đang chuyển' -> 'Hủy'`. | Depends on `TON_KHO` and `PHIEU_CHUYEN_KHO`. |
| **DEC-07** | Dedicated auth tables (`TAI_KHOAN`, `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, `THIET_BI_KIOSK`) | Preserves `HOI_VIEN` and `NHAN_VIEN`; supports all 7 Unified Auth states + Kiosk devices (`docs/AUTH_SCHEMA_PROPOSAL.md`). | Prerequisite for Phase 2 backend auth & Kiosk endpoints. |
| **DEC-08** | Defer UI-driven display fields until Stitch exports are reviewed | Avoids speculative migrations. | Blocked only on Stitch export review. |

---

## 2. Recommended Phase 2.3 Execution Sequence
1. **Migration 01 (`database/step7_auth_schema.sql`)**: Create `TAI_KHOAN`, `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, `THIET_BI_KIOSK` (`DEC-07`).
2. **Migration 02 (`database/step7_branch_checkin.sql`)**: Add `CHI_NHANH.SucChua` (`DEC-03`), create `CHECK_IN_ACTIVE` (`DEC-02`), and create official `sp_checkin` / `sp_checkout` (`DEC-01`, `DEC-04`).
3. **Migration 03 (`database/step7_inventory_procedures.sql`)**: Create atomic `sp_thanh_toan_hoa_don`, `sp_huy_hoa_don`, and `sp_chuyen_kho_*` (`DEC-05`, `DEC-06`).
4. **Verification**: Re-run full unit, concurrency, seed, Step 5 optimization, and integrated `S0`–`S3` benchmarks.

