# Independent Review Remediation Report (Phase 2.2.2)

**Branch:** `fix/database-integration` (base `origin/main` `85d3b15`)  
**PostgreSQL Environment:** Isolated Docker `postgres:16` (`PostgreSQL 16.16`, `127.0.0.1:5434`)  
**Status:** All Phase 2.2.1 review findings (`REV-01`, `REV-02`, `REV-03`) and annual spending rollover verification resolved and verified.

---

## 1. `REV-01` — PT Session Consistency (`LICH_HEN_PT` <-> `DANG_KY_GOI`)
- **Schema Extension (`database/step3_vd02_vd05.sql`)**:
  - Added idempotent `MaDangKy VARCHAR(20) NULL REFERENCES DANG_KY_GOI(MaDangKy) ON UPDATE CASCADE ON DELETE RESTRICT` and partial index `idx_lhpt_madangky`.
  - Updated `sp_dat_lich_hen_pt` to lock the member (`pg_advisory_xact_lock(hashtext('HV_PT:' || p_MaHoiVien))`) and lock the exact eligible `DANG_KY_GOI` row (`FOR UPDATE OF dkg`), verifying `(SoBuoiConLai - active_booked_count) > 0` before binding `MaDangKy` into `LICH_HEN_PT`.
  - Updated `fn_xu_ly_trang_thai_lich_hen()` to deduct `SoBuoiConLai = SoBuoiConLai - 1` from the exact `NEW.MaDangKy` package (never `GREATEST(0, ...)`, never deducting from an unrelated package).
- **Seed Alignment (`database/step4_seed_data.py`)**:
  - Generated all `75,000` `LICH_HEN_PT` rows bound to valid PT `DANG_KY_GOI` packages (`MaDangKy` populated), never exceeding `SoBuoiPT`, and synced `DANG_KY_GOI.SoBuoiConLai = SoBuoiPT - completed_count`.
  - Verified `0` `LICH_HEN_PT` without `MaDangKy`, `0` `pt_session_mismatch`, and `0` `pt_overbooked_packages` across both `UTC` and `Asia/Ho_Chi_Minh`.

## 2. `REV-02` — Paid Invoice Immutability (`database/step3_hoadon_hang.sql`)
- Added `trg_hd_bao_ve_da_thanh_toan` (`BEFORE UPDATE ON HOA_DON`) preventing any mutation to `MaHoiVien`, `MaChiNhanh`, `MaNhanVien`, `NgayLap`, `TongTien`, `GiamGia`, `ThanhTien`, `KenhLap`, `HinhThucThanhToan`, or non-cancel status changes once `TrangThai = 'Đã thanh toán'` (and blocking all edits on `'Đã hủy'`).
- Added `trg_ctsp_bao_ve_hd` and `trg_ctdv_bao_ve_hd` (`BEFORE INSERT OR UPDATE OR DELETE`) blocking line-item mutations on `'Đã thanh toán'` or `'Đã hủy'` invoices so direct SQL cannot bypass the invariant.
- Preserved `'Đã thanh toán' -> 'Đã hủy'` (requiring `NgayHuy` + `LyDoHuy`) and verified `TongChiTieuNam` / `DiemTichLuy` remain consistent.

## 3. `REV-03` — Payment Lifecycle Verification (`database/step3_hoadon_hang.sql`)
- Standard unpaid-to-paid transition (`'Chưa thanh toán' -> 'Đã thanh toán'`) activates `'Chờ thanh toán'` `DANG_KY_GOI` rows with `SoBuoiConLai = COALESCE(SoBuoiPT, 0)`.
- Updated `fn_tinh_ngayketthuc_dangkygoi()` (`BEFORE INSERT`) so inserting a `'Chờ thanh toán'` `DANG_KY_GOI` row against an already-paid `HOA_DON` automatically activates it with `SoBuoiConLai`, while inserting against a `'Đã hủy'` `HOA_DON` is rejected.

## 4. Annual Spending Rollover (`database/step3_hoadon_hang.sql`)
- Added `fn_dong_bo_tong_chi_tieu_nam(p_nam INTEGER)` to recompute `HOI_VIEN.TongChiTieuNam` for a given calendar year without altering `MaHang` or `DiemTichLuy` (preserving existing policy).

