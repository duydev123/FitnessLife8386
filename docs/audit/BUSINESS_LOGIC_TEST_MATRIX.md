# Business Logic Test Matrix

**Audit Branch:** `audit/database-integration` (`origin/main` `85d3b15`)  
**Runtime Environment:** Isolated Docker `postgres:16` (`PostgreSQL 16.16`)

| # | Business Module | Primary Tables | Verified Runtime Behavior | Runtime Status |
|---|---|---|---|---|
| 1 | Members & Tiers | `HOI_VIEN`, `HANG_HOI_VIEN` | `test_step3_hoadon_hang.sql` (`3A`, `3B`, `4`, `5A`) passed; `DB-02` confirmed 2024 invoice inflates `TongChiTieuNam` | **PASS WITH DEFECTS** (`DB-02`) |
| 2 | Service Packages | `GOI_DICH_VU`, `DANG_KY_GOI` | `2A`, `2B`, `5B` passed; `DB-01` confirmed `SoBuoiConLai` stays `0` when PT package is activated via `HOA_DON` | **FAIL** (`DB-01`) |
| 3 | Invoice Calc & Payment | `HOA_DON`, `CHI_TIET_SAN_PHAM`, `CHI_TIET_DICH_VU` | `1A`, `1B`, `1C`, `6A`, `6B` passed (totals, discounts, `CK_HD_HuyHoaDon`) | **PASS** |
| 4 | Product Inventory | `SAN_PHAM`, `TON_KHO` | Selling 3 units of `SP01` via `HOA_DON` left `TON_KHO.SoLuongTon` unchanged (`10 -> 10`); no deduction trigger | **FAIL (Missing Logic)** |
| 5 | Stock Transfers | `PHIEU_CHUYEN_KHO`, `CHI_TIET_PHIEU_CHUYEN_KHO` | Schema constraints exist (`CK_PCK_KhacChiNhanh`, `UQ_CTPCK_Phieu_SP`); no trigger/SP moves `TON_KHO` | **NOT VERIFIED (Missing Logic)** |
| 6 | PT Working Schedules | `LICH_LAM_VIEC_PT` | Table constraints (`ThuTrongTuan` 2–8, `GioKetThuc > GioBatDau`) active; no overlap trigger | **PASS WITH CONDITIONS** |
| 7 | PT Booking & Overbooking | `LICH_HEN_PT` | `sp_dat_lich_hen_pt`, `ex_lichhenpt_overbooking`, `trg_kiem_tra_pt_cong_tac`, `trg_trang_thai_lich_hen` all passed | **PASS** (blocked by `DB-01` for new purchases) |
| 8 | PT Reviews | `LICH_HEN_PT` | `DiemDanhGia = 5, NhanXet = 'Tot'` accepted on `'Đã hoàn thành'` | **PASS** |
| 9 | Employee Transfers & History | `NHAN_VIEN`, `LICH_SU_CONG_TAC` | `trg_chong_lan_lich_su` active; 0 overlapping rows in 592 seeded records | **PASS** |
| 10 | Payroll & PT Commission | `NHAN_VIEN`, `LICH_SU_CONG_TAC`, `LICH_HEN_PT` | `fn_tinh_hoa_hong_pt_thang(5, 2025)` returned `('NV001', 'CN02', 1, 50000.00)` | **PASS** |
| 11 | Branch Operations | `CHI_NHANH` | `CK_ChiNhanh_GioHoatDong` active; `SucChua` missing (`DB-04`) | **PASS WITH DEFECTS** (`DB-04`) |
| 12 | Check-in / Check-out | `CHECK_IN` | Only benchmark-only `01_checkin_procedure.sql` exists; no official check-out or duplicate-session guard (`DB-05`) | **FAIL** (`DB-05`) |
| 13 | Reporting | `mv_thong_ke_checkin_thang`, `mv_doanh_thu_thang_chinhanh` | Created (`733.89 ms`) and refreshed concurrently (`663.45 ms`); `S3` query fingerprints match `S0` | **PASS** |
