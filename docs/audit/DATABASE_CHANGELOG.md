# Database Changelog (Phases 2.2 – 2.3.2)

**Branch:** `fix/database-integration` (base `origin/main` `85d3b15`)

## Modified & Created Files
1. **`database/step3_hoadon_hang.sql`**: `DB-01`, `DB-02`, `REV-02`, `REV-03`, `fn_dong_bo_tong_chi_tieu_nam`, hardened `fn_bao_ve_chitiet_hoa_don()`.
2. **`database/step3_vd02_vd05.sql`**: `REV-01` (`LICH_HEN_PT.MaDangKy` FK, `idx_lhpt_madangky`, `sp_dat_lich_hen_pt` reservation check) + `trg_lhpt_kiem_tra_goi_pt`.
3. **`database/step4_seed_data.py`**: `DB-06` & `REV-01` (DB-synced clock, `SoBuoiPT`/`SoBuoiConLai`, `LICH_HEN_PT` linked to `MaDangKy`, non-overlapping `CHECK_IN`).
4. **`database/step5_optimization/01_index_inventory.sql`**: `DB-07` qualified table aliases.
5. **`database/step5_optimization/07_partition_maintenance.sql`**: `PART-01` (`ACCESS EXCLUSIVE` lock, open-session block before `DETACH`/`DROP`, fixed `search_path`, `REVOKE FROM PUBLIC`).
6. **`database/step7_branch_checkin.sql`** *(New)*: `DEC-01`–`DEC-04` (`CHI_NHANH.SucChua`, `CHECK_IN_ACTIVE`, `sp_checkin`/`sp_checkout` `SECURITY DEFINER SET search_path = public, pg_temp`).
7. **`database/step7_inventory_procedures.sql`** *(New)*: `DEC-05`–`DEC-06` (`sp_thanh_toan_hoa_don`, `sp_huy_hoa_don`, `sp_*_phieu_chuyen_kho` `SECURITY DEFINER SET search_path = public, pg_temp`, no custom GUC trust).
8. **`database/step7_security_hardening.sql`** *(New)*: `SEC-01` (`fitnesslife_migrator` & `fitnesslife_app` `NOLOGIN` roles, `PUBLIC` revocations, least-privilege table/column/procedure grants).
9. **`database/step8_auth_schema.sql`** *(New — Phase 2.4A)*: `DEC-07` (5 auth tables `TAI_KHOAN`, `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, `PHIEN_DANG_NHAP`, `THIET_BI_KIOSK`, `trg_auth_normalize_taikhoan`, 5 `sp_auth_*` `SECURITY DEFINER` procedures, restricted `fitnesslife_auth` role).
10. **`database/step9_ui_database_alignment.sql`** *(New — Phase 2.4B)*: `UIDEC-03` (`DICH_VU_CHI_NHANH` + backfill + `sp_cap_nhat_trang_thai_dich_vu_chi_nhanh`) & `UIDEC-06` (`fitnesslife_hq` role + 10 protected `sp_hq_*` procedures; `HOA_DON.HinhThucThanhToan` preserved per `UIDEC-01`).
11. **`database/step10_final_business_rules.sql`** *(New — Phase 2.4.3–2.4.6)*: `DEC-09` (`TON_KHO.NguongCanhBao`, `v_ton_kho_chi_nhanh`, `sp_cap_nhat_nguong_canh_bao_ton_kho`), `DEC-10`, `F-02`/`F-05` (`REVOKE ALL`), và **`F-03`** (`trg_lhpt_kiem_tra_goi_pt` trên cả `INSERT` & `UPDATE` lập lịch, `sp_doi_lich_hen_pt`).
12. **`database/step6_benchmark/runners/run_concurrency.py` & `run_final_benchmark.py`** *(Phase 2.4.5–2.5)*: Chuyển concurrency sang `sp_checkin` + `sp_checkout` và chạy benchmark hợp nhất `S0`–`S3` vào `results/final/` và `charts/final/`.
