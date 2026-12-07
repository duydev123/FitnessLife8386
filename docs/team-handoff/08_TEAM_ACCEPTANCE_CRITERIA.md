# Tiêu chí Nghiệm thu Đội ngũ (`08_TEAM_ACCEPTANCE_CRITERIA.md`)

1. **Cài đặt & Nâng cấp (`F-01`):** Cài mới và nâng cấp từ DB 779k+ dòng chạy thành công với `ON_ERROR_STOP=1`, schema tương đương 100%, không mất dữ liệu kinh doanh.
2. **Bảo mật & Phân quyền (`F-02`, `F-05`, `SEC-01`):** `0` hàm `fn_*`/`sp_*` mở cho `PUBLIC`; `30/30` đối tượng `SECURITY DEFINER` khóa `search_path = public, pg_temp`; 3 runtime role (`fitnesslife_app`, `fitnesslife_auth`, `fitnesslife_hq`) cách ly chặt chẽ.
3. **Toàn vẹn Nghiệp vụ (`DEC-07`, `DEC-09`, `DEC-10`, `UIDEC-01`–`08`):** Toàn bộ kiểm thử Auth (`19/19`), Alignment (`15/15`), `DEC-09` & `DEC-10` (`23/23`), và `test_step3_hoadon_hang.sql` (`12/12`) đều PASS.
4. **Benchmark Readiness (`F-05`):** `run_concurrency.py` chạy qua `sp_checkin` + `sp_checkout` với `0.0%` lỗi trong smoke test, sẵn sàng chạy full S0–S3 sau khi có phê duyệt Phase 2.5.

