# Báo cáo Khắc phục Cơ sở dữ liệu Cuối cùng (`FINAL_DATABASE_REMEDIATION_REPORT.md`)

- **Nhánh:** `fix/database-integration` (baseline `origin/main` `85d3b15`)
- **Môi trường kiểm chứng:** Docker PostgreSQL `16.16` (`fitnesslife-postgres-audit`, `127.0.0.1:5434`).

## 1. Nguyên nhân gốc & Biện pháp Khắc phục
1. **`F-01` (CRITICAL — `RESOLVED`):** Snapshot nguồn `fitnesslife_fix_utc` được tạo trước `REV-01/02/03`, và lần chạy nâng cấp trước bỏ qua `step3_hoadon_hang.sql` + `step3_vd02_vd05.sql`. Đã chuẩn hóa quy trình nâng cấp trên `fitnesslife_p245_upgrade` (từ `fitnesslife_p222_utc` 779k+ dòng) chạy đầy đủ `step3_*` -> `step5_{02,05,07}` -> `step7_*` -> `step8` -> `step9` -> `step10`, khôi phục 100% `LICH_HEN_PT.MaDangKy`, `trg_lhpt_kiem_tra_goi_pt`, `trg_hd_bao_ve_da_thanh_toan`, và `fn_dong_bo_tong_chi_tieu_nam()`.
2. **`F-02` (HIGH — `RESOLVED`):** Bổ sung `REVOKE ALL ON FUNCTION public.fn_kiem_tra_goi_pt_lich_hen() FROM PUBLIC, fitnesslife_app, fitnesslife_auth, fitnesslife_hq;` trong `database/step10_final_business_rules.sql:400`.
3. **`F-03` (MEDIUM — `BUSINESS DECISION REQUIRED`):** Không tự ý thay đổi quy tắc dời lịch PT (`UPDATE MaChiNhanh`) khi `DICH_VU_CHI_NHANH = 'Tạm ngừng'`; giữ nguyên làm quyết định chờ duyệt trong `UNRESOLVED_BUSINESS_DECISIONS.md`.
4. **`F-04` (LOW — `RESOLVED`):** Xác minh `fitnesslife_app` chỉ có `SELECT` trên `HOA_DON.TrangThai` (`step7_security_hardening.sql:73-75`), còn `fitnesslife_migrator` giữ quyền bulk-load lịch sử có kiểm soát bởi `trg_hd_yeu_cau_sp_kho`.
5. **`F-05` (BLOCKER Phase 2.5 — `RESOLVED`):** Cập nhật `database/step6_benchmark/runners/run_concurrency.py` gọi `CALL public.sp_checkin(...)` + `CALL public.sp_checkout(...)` thay cho `fn_hoang_thuc_hien_checkin`, và thu hồi `PUBLIC` trên `fn_truncate_checkin_global_id()` trong `step10_final_business_rules.sql:402-408`.
6. **`F-06` (INFO — `RESOLVED`):** Xác minh `fn_dong_bo_tong_chi_tieu_nam(INTEGER)` tính lại chính xác `41,538` hội viên, reset về `0` khi sang năm mới, và chạy lại idempotent.
7. **`F-07` (INFO — `RESOLVED`):** `0` chỉ mục trùng lặp và `97/97` khóa ngoại hợp lệ (`convalidated = true`) trên `fitnesslife_p245_upgrade`.

