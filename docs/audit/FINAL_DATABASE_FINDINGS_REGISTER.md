# Sổ đăng ký Phát hiện Kiểm tra Độc lập Cuối cùng (`FINAL_DATABASE_FINDINGS_REGISTER.md`)

| Mã | Mức độ | Phân hệ / Đối tượng | Trạng thái cuối (Phase 2.4.5) | Tóm tắt xử lý & Bằng chứng | Reviewer |
|---|---|---|---|---|---|
| **F-01** | CRITICAL | Nâng cấp `step3_*` (`LICH_HEN_PT.MaDangKy`, `trg_lhpt_kiem_tra_goi_pt`, `trg_hd_bao_ve_da_thanh_toan`, `fn_dong_bo_tong_chi_tieu_nam`) | **`RESOLVED`** | Nâng cấp `fitnesslife_p245_upgrade` từ `fitnesslife_p222_utc` qua đầy đủ `step3_*` -> `step10`; chuẩn hóa `DATABASE_INSTALLATION_ORDER.md`. | Hoàng, Huy, Khánh, Duỹ |
| **F-02** | HIGH | `fn_kiem_tra_goi_pt_lich_hen()` (`PUBLIC` ACL) | **`RESOLVED`** | Thêm `REVOKE ALL` trong `step10_final_business_rules.sql:400`; `0` rò rỉ `PUBLIC` ở cả `fresh` và `upgrade`. | Hoàng, Duỹ |
| **F-03** | MEDIUM | Dời lịch PT (`UPDATE MaChiNhanh`/giờ/HLV) khi `DICH_VU_CHI_NHANH = 'Tạm ngừng'` | **`RESOLVED`** | Triển khai `F-03` Option A trong `step10_final_business_rules.sql` (`trg_lhpt_kiem_tra_goi_pt` + `sp_doi_lich_hen_pt`), `22/22` test PASS. | Khánh, Hoàng |
| **F-04** | LOW | Chèn trực tiếp `HOA_DON` `'Đã thanh toán'` bởi `migrator` | **`RESOLVED`** | `fitnesslife_app` bị chặn (`permission denied`); `fitnesslife_migrator` được bảo lưu cho bulk-load lịch sử có kiểm soát. | Huy, Hoàng |
| **F-05** | LOW (Blocker 2.5) | `run_concurrency.py` & `fn_truncate_checkin_global_id()` | **`RESOLVED`** | `run_concurrency.py:57-83` gọi `sp_checkin` + `sp_checkout` (`6/6` smoke test `0.0%` err); thu hồi `PUBLIC` trên `fn_truncate_checkin_global_id()`. | Hoàng |
| **F-06** | INFO | `fn_dong_bo_tong_chi_tieu_nam(INTEGER)` | **`RESOLVED`** | Đã test rollover `41,538 -> 0 -> 41,538` và đặc tả cron 01/01 (`Asia/Ho_Chi_Minh`, role `fitnesslife_migrator`). | Huy, Hoàng |
| **F-07** | INFO | Toàn vẹn Index & FK | **`RESOLVED`** | `0` index trùng lặp và `97/97` FK `convalidated = true` trên `fitnesslife_p245_upgrade`. | Duỹ, Hoàng |
