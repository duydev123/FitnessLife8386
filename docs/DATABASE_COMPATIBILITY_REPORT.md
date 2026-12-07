# Database Compatibility & Gap Report

**Inspected Sources (Read-Only):**
- `database/table.sql` (17 tables)
- `database/step3_hoadon_hang.sql` (Huy)
- `database/step3_vd02_vd05.sql` (Khanh)
- `database/step5_optimization/*` & `database/step6_benchmark/*` (Hoang)

---

## 1. Existing Tables & Key Constraints (`database/table.sql`)
- **Membership**: `HANG_HOI_VIEN` (`MaHang` PK, `TenHang` IN `Silver|Gold|Platinum`), `HOI_VIEN` (`MaHoiVien` PK, `MaHang` FK, `SDT` UNIQUE `^0[0-9]{9,10}$`, `Email`, `CCCD` UNIQUE 12 digits, `TongChiTieuNam`, `DiemTichLuy`), `DANG_KY_GOI` (`MaDangKy` PK, `MaHoiVien` FK, `MaGoi` FK, `MaHoaDon` FK, `TrangThai`).
- **Organization & Staff**: `CHI_NHANH` (`MaChiNhanh` PK, `TrangThai`, `GioDongCua > GioMoCua`), `NHAN_VIEN` (`MaNhanVien` PK, `MaChiNhanh` FK, `LoaiNhanVien` IN `HLV|Lễ tân|Quản lý chi nhánh|Nhân viên bán hàng`), `LICH_SU_CONG_TAC` (`MaLichSu` PK, `MaNhanVien` FK, `MaChiNhanh` FK).
- **Catalog & Inventory**: `GOI_DICH_VU`, `SAN_PHAM`, `TON_KHO` (`(MaSanPham, MaChiNhanh)` PK, `SoLuongTon >= 0`), `PHIEU_CHUYEN_KHO`, `CHI_TIET_PHIEU_CHUYEN_KHO`.
- **Billing**: `HOA_DON` (`MaHoaDon` PK, `ThanhTien = TongTien - GiamGia`, `KenhLap` IN `Online|Offline`, `CK_HD_KenhLap_NV`, `CK_HD_HuyHoaDon`), `CHI_TIET_SAN_PHAM`, `CHI_TIET_DICH_VU`.
- **PT & Check-in**: `LICH_LAM_VIEC_PT` (`ThuTrongTuan` 2–8, `GioKetThuc > GioBatDau`), `LICH_HEN_PT` (`KetThuc > BatDau`, `DiemDanhGia` 1–5), `CHECK_IN` (`MaCheckIn` PK, `ThoiGianRa >= ThoiGianVao`).

> **PostgreSQL Identifier Note:** All identifiers in `table.sql` are unquoted, so PostgreSQL folds table and column names to **lowercase** (e.g., `hoi_vien`, `mahoivien`, `nhan_vien`, `manhanvien`).

---

## 2. Existing Triggers, Functions & Procedures (Reuse Required)
- **`database/step3_hoadon_hang.sql`**:
  - `fn_tinh_thanhtien_hoadon()` + `trg_hd_tinh_thanhtien`
  - `fn_capnhat_tongtien_hoadon()` + `trg_ctsp_capnhat_tongtien_hd`, `trg_ctdv_capnhat_tongtien_hd`
  - `fn_tinh_ngayketthuc_dangkygoi()` + `trg_dkg_tinh_ngayketthuc`
  - `fn_xet_hang_hoivien(p_tong_chi_tieu)` & `fn_tinh_giamgia_theo_hang(...)`
  - `fn_capnhat_diem_hang_hoivien()` + `trg_hd_capnhat_diem_hang`
  - `fn_kich_hoat_dangkygoi_sau_thanh_toan()` + `trg_kich_hoat_goi_sau_thanh_toan`
- **`database/step3_vd02_vd05.sql`**:
  - `fn_kiem_tra_pt_tai_chi_nhanh()` + `trg_kiem_tra_pt_cong_tac`
  - `fn_xu_ly_trang_thai_lich_hen()` + `trg_trang_thai_lich_hen`
  - `sp_dat_lich_hen_pt(...)`
  - `fn_kiem_tra_chong_lan_lich_su()` + `trg_chong_lan_lich_su`
  - `fn_tinh_hoa_hong_pt_thang(...)` & `sp_bao_cao_luong_thang(p_Thang, p_Nam)`
- **`database/step5_optimization/`**:
  - 5 partial/covering indexes (`02_create_indexes.sql`)
  - Monthly range partitioning of `CHECK_IN` + `CHECK_IN_GLOBAL_ID` trigger (`03_partition_check_in.sql`)
  - Materialized Views `mv_thong_ke_checkin_thang` & `mv_doanh_thu_thang_chinhanh` (`05_reporting_views.sql`)

---

## 3. Authentication & Schema Gap Report

| Gap ID | Severity | Description | Recommended Resolution (Next Phase) |
|---|---|---|---|
| **GAP-01** | **Blocker (Auth)** | `HOI_VIEN` and `NHAN_VIEN` have **no password hash or auth columns** (`password_hash`, `is_active`, `last_login_at`). | Add an authentication table (e.g., `TAI_KHOAN` referencing `HOI_VIEN` / `NHAN_VIEN`) or add credential columns via an approved `database/` migration. |
| **GAP-02** | **Blocker (Roles)** | `NHAN_VIEN.LoaiNhanVien` `CHECK` constraint only allows `'HLV'`, `'Lễ tân'`, `'Quản lý chi nhánh'`, `'Nhân viên bán hàng'`. There is **no `Headquarters` or `Kiosk` account type** in the schema. | Support `headquarters` and `kiosk` account types in a dedicated `TAI_KHOAN` table (or extend `LoaiNhanVien` with team approval). |
| **GAP-03** | **Medium (Capacity)** | `CHI_NHANH` in `table.sql` has no `SucChua` (branch capacity) column; `hoang_dependencies/temporary_functions/04_branch_capacity_ref.sql` used a temporary `200` capacity reference for benchmark Q05. | Decide whether to add `SucChua` to `CHI_NHANH` or store branch capacity in app config/table. |
| **GAP-04** | **Medium (Check-in SP)** | Production check-in/check-out API needs to match or replace the benchmark-only `hoang_dependencies/temporary_functions/01_checkin_procedure.sql`. | Implement official check-in service/repository transaction in `server/src/modules/checkin/`. |

