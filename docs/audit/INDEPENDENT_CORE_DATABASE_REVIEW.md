# Independent Core Database Remediation Review (Phase 2.2.1)

**Branch Reviewed:** `fix/database-integration` (vs `origin/main` `85d3b15`)  
**PostgreSQL Environment:** Isolated Docker `postgres:16` (`PostgreSQL 16.16`, `127.0.0.1:5434`)  
**Verdict:** **`REQUEST CHANGES`**

---

## 1. Diff Scope & Cleanliness
- `git diff --stat origin/main`:
  - `database/step3_hoadon_hang.sql` (+36/-? -> 3 files changed, 139 insertions, 57 deletions)
  - `database/step4_seed_data.py`
  - `database/step5_optimization/01_index_inventory.sql`
  - Untracked: `docs/audit/` (13 audit/remediation reports)
- **Zero unrelated changes** in `client/`, `server/`, `design/`, or `table.sql`.

---

## 2. Review Findings (Ordered by Severity)

### REV-01 — Seed Data `SoBuoiConLai` Not Aligned With Completed `LICH_HEN_PT` Sessions
- **Severity:** **High**
- **File & Line:** `database/step4_seed_data.py#L370`, `#L441-L489`
- **Reproducible Evidence (`fitnesslife_fix_utc`):**
  - Querying `DANG_KY_GOI` vs `LICH_HEN_PT` on the seeded `UTC` database returned:
    - `Members with active/expired PT package AND completed LICH_HEN_PT`: **`9,367`**
    - `PT packages whose SoBuoiConLai still equals full SoBuoiPT despite completed LICH_HEN_PT`: **`10,552`**
  - `step4_seed_data.py` sets `so_buoi_con_lai = goi_dict[ma_goi]['sobuoi']` (`10, 24, 48, 96`) when building `dkg_rows`, and never decrements `SoBuoiConLai` for completed `LICH_HEN_PT` sessions (`TrangThai = 'Đã hoàn thành'`).
- **Recommended Fix:** After generating `LICH_HEN_PT` (or while generating `LICH_HEN_PT`), decrement `SoBuoiConLai` (bounded at `>= 0`) on the member's matching PT `DANG_KY_GOI` row for each `'Đã hoàn thành'` session (or generate PT `LICH_HEN_PT` only for members who hold a PT `DANG_KY_GOI` with remaining sessions).

### REV-02 — Paid Invoice `ThanhTien` & `NgayLap` Mutations Leave `TongChiTieuNam` / `DiemTichLuy` Stale
- **Severity:** **Medium**
- **File & Line:** `database/step3_hoadon_hang.sql#L229-L295`
- **Reproducible Evidence (`fitnesslife_review_tmp`):**
  - **Edge 1A (`ThanhTien` mutation while `'Đã thanh toán'`)**: Inserted paid `HD_AMT` (`10,000,000`) -> `HOI_VIEN = (10000000.00, 100)`. Updated `GiamGia = 2000000` -> `HOA_DON.ThanhTien = 8000000.00`, **but `HOI_VIEN` stayed `(10000000.00, 100)`** because Case 1 (`#L229-L230`) only runs when `OLD.TrangThai IS DISTINCT FROM 'Đã thanh toán'`.
  - **Edge 1B (`NgayLap` mutation while `'Đã thanh toán'`)**: Updated `HOA_DON.NgayLap` from `CURRENT_TIMESTAMP` to `'2024-05-01 10:00:00'` -> `TongChiTieuNam` remained `10000000.00` because `trg_hd_capnhat_diem_hang` (`#L294`) only listens to `UPDATE OF TrangThai, ThanhTien, NgayHuy, LyDoHuy` (omits `NgayLap`).
- **Recommended Fix:**
  1. Add `NgayLap` to `UPDATE OF TrangThai, ThanhTien, NgayLap, NgayHuy, LyDoHuy ON HOA_DON`.
  2. Handle `TG_OP = 'UPDATE' AND OLD.TrangThai = 'Đã thanh toán' AND NEW.TrangThai = 'Đã thanh toán'` in `fn_capnhat_diem_hang_hoivien()` by applying the delta between `NEW` and `OLD` (`TongChiTieuNam` year-filtered delta + `DiemTichLuy` delta), or explicitly forbid editing `ThanhTien`/`NgayLap` on already-paid invoices via a `BEFORE UPDATE` guard.

### REV-03 — Note on Direct `INSERT` of Paid `HOA_DON` Before `DANG_KY_GOI`
- **Severity:** **Info / Design Note**
- **File & Line:** `database/step3_hoadon_hang.sql#L337-L341`
- **Evidence:** `trg_kich_hoat_goi_sau_thanh_toan` is `AFTER UPDATE OF TrangThai ON HOA_DON`. If an application inserts `HOA_DON` directly as `'Đã thanh toán'` *and* inserts `DANG_KY_GOI` afterward, `DANG_KY_GOI` must already be inserted as `'Đang hiệu lực'` with `SoBuoiConLai` initialized (or use the standard flow: `HOA_DON` `'Chưa thanh toán'` -> `DANG_KY_GOI` `'Chờ thanh toán'` -> `UPDATE HOA_DON SET TrangThai = 'Đã thanh toán'`).

---

## 3. Verified Passing Areas
- **Migration Order Compatibility**: Verified both `step3_hoadon_hang -> step3_vd02_vd05` and reverse `step3_vd02_vd05 -> step3_hoadon_hang` on fresh PostgreSQL 16 DBs (`ON_ERROR_STOP=1`, 0 errors).
- **PT Activation (`DB-01`)**: `12 -> 11` on booking/completion, repeat update preserves `11`, concurrent booking `1 OK / 1 rejected`, cancellation sets `DANG_KY_GOI.TrangThai = 'Đã hủy'`.
- **Seed Check-ins & Dual Timezones (`DB-06`)**: `0` overlapping `CHECK_IN` sessions, `0` negative inventory, `0` invoice mismatches, succeeds in both `UTC` (`779,521` rows) and `Asia/Ho_Chi_Minh` (`779,509` rows).
- **Step 5 Optimization (`DB-07`)**: `01_index_inventory.sql` (31 rows), `02_create_indexes.sql`, `03_partition_check_in.sql` (`350,000` rows, `global_id_count=350000`), `05_reporting_views.sql`, `06_refresh_summary.sql`, `07_partition_maintenance.sql`, `regression_test.sql` (6/6 PASS), and `08_rollback.sql` all **PASS**.

