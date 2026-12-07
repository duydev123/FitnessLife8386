# Báo cáo Xác minh Độc lập sau Khắc phục (`INDEPENDENT_REMEDIATION_VERIFICATION.md`)

- **Chế độ:** Kiểm tra độc lập chỉ đọc (Task I, subagent `f95df613`) trên tệp nguồn và catalog PostgreSQL `16.16` (`fitnesslife_p245_fresh` & `fitnesslife_p245_upgrade`).

| Mã | Mức độ ban đầu | Trạng thái cuối | Tệp / Đối tượng & Bằng chứng xác minh | Reviewer |
|---|---|---|---|---|
| **F-01** | CRITICAL | **`RESOLVED`** | Cả `fresh` và `upgrade` đều có đủ `LICH_HEN_PT.MaDangKy`, `trg_lhpt_kiem_tra_goi_pt`, `trg_hd_bao_ve_da_thanh_toan`, `trg_ctsp_bao_ve_hd`, `trg_ctdv_bao_ve_hd`, `fn_dong_bo_tong_chi_tieu_nam(integer)`. | Hoàng, Huy, Khánh, Duỹ |
| **F-02** | HIGH | **`RESOLVED`** | `step10_final_business_rules.sql:396-419`; `0` hàm `fn_*`/`sp_*` rò rỉ `PUBLIC` (`fn_kiem_tra_goi_pt_lich_hen()` = `{fitnesslife=X/fitnesslife}`). | Hoàng, Duỹ |
| **F-03** | MEDIUM | **`BUSINESS DECISION REQUIRED`** | Xác nhận không tự ý sửa quy tắc dời lịch PT (`UPDATE MaChiNhanh`); giữ nguyên quyết định chờ duyệt. | Khánh, Hoàng |
| **F-04** | LOW | **`RESOLVED`** | `fitnesslife_app` bị chặn `permission denied` khi thử chèn `HOA_DON.TrangThai='Đã thanh toán'`; `fitnesslife_migrator` được bảo lưu cho bulk-load. | Huy, Hoàng |
| **F-05** | LOW (Blocker 2.5) | **`RESOLVED`** | `run_concurrency.py:57-83` gọi `sp_checkin` + `sp_checkout`; `fn_truncate_checkin_global_id()` có `proacl = {fitnesslife=X/fitnesslife}`. | Hoàng |
| **F-06** | INFO | **`RESOLVED`** | `fn_dong_bo_tong_chi_tieu_nam(integer)` tồn tại ở cả 2 DB (`{fitnesslife=X/fitnesslife}`), kèm đặc tả cron 01/01. | Huy, Hoàng |
| **F-07** | INFO | **`RESOLVED`** | `0` index trùng lặp và `97/97` FK `convalidated = true` trên `fitnesslife_p245_upgrade`. | Duỹ, Hoàng |

