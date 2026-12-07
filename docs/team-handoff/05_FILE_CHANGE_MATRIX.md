# Ma trận Thay đổi Tệp (`05_FILE_CHANGE_MATRIX.md`)

| Tệp thực tế trong Repository | Trạng thái | Tóm tắt thay đổi | Thành viên phụ trách |
|---|---|---|---|
| `database/table.sql` | `NO_CHANGE` | Giữ nguyên 17 bảng lõi nền tảng | Duỹ |
| `database/step3_hoadon_hang.sql` | `MODIFIED (Phase 2.2)` | `DB-01`, `DB-02`, `REV-02`, `REV-03`, `fn_dong_bo_tong_chi_tieu_nam()` | Huy |
| `database/step3_vd02_vd05.sql` | `MODIFIED (Phase 2.2.2)` | `LICH_HEN_PT.MaDangKy`, `trg_lhpt_kiem_tra_goi_pt`, `sp_dat_lich_hen_pt` | Khánh |
| `database/step4_seed_data.py` | `MODIFIED (Phase 2.2.2)` | Đồng bộ `MaDangKy`, clock UTC/VN, `CHECK_IN` không chồng lấn | Huy |
| `database/step5_optimization/01_index_inventory.sql` | `MODIFIED (Phase 2.2)` | `DB-07` qualified alias | Hoàng |
| `database/step5_optimization/07_partition_maintenance.sql` | `MODIFIED (Phase 2.3.2)` | `PART-01` (`ACCESS EXCLUSIVE`, chặn session mở) | Hoàng |
| `database/step6_benchmark/runners/run_concurrency.py` | `MODIFIED (Phase 2.4.5)` | `F-05`: chuyển từ `fn_hoang_thuc_hien_checkin` sang `sp_checkin` + `sp_checkout` | Hoàng |
| `database/step7_branch_checkin.sql` | `ADDED (Phase 2.3)` | `DEC-01`–`DEC-04` (`CHECK_IN_ACTIVE`, `sp_checkin`, `sp_checkout`, `SucChua`) | Duỹ + Hoàng |
| `database/step7_inventory_procedures.sql` | `ADDED (Phase 2.3)` | `DEC-05`–`DEC-06` (`sp_thanh_toan_hoa_don`, `sp_huy_hoa_don`, `sp_*_phieu_chuyen_kho`) | Duỹ + Huy |
| `database/step7_security_hardening.sql` | `ADDED (Phase 2.3.2)` | `SEC-01` (`fitnesslife_app`, `fitnesslife_migrator`, thu hồi `PUBLIC`) | Duỹ + Hoàng |
| `database/step8_auth_schema.sql` | `ADDED (Phase 2.4A)` | `DEC-07` (5 bảng auth, `sp_auth_*`, `fitnesslife_auth`) | Duỹ + Hoàng |
| `database/step9_ui_database_alignment.sql` | `ADDED (Phase 2.4B)` | `UIDEC-03` (`DICH_VU_CHI_NHANH`), `UIDEC-06` (`fitnesslife_hq`, 10 `sp_hq_*`) | Duỹ + Khánh |
| `database/step10_final_business_rules.sql` | `ADDED (Phase 2.4.3–2.4.5)` | `DEC-09` (`NguongCanhBao`), `DEC-10`, `F-02`/`F-05` `REVOKE` | Huy + Khánh + Duỹ |
| `client/**`, `server/**`, `design/stitch/**` | `NO_CHANGE` | Bảo toàn nguyên vẹn trong suốt Phase 2.4.x | Toàn đội |

