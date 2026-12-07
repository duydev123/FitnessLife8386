# Phân tích Execution Plan (`FINAL_EXECUTION_PLAN_ANALYSIS.md`)

Nguồn: `database/step6_benchmark/results/final/execution-plans/*.json` và `query_summary.csv`.

1. **`Q01` (`DANG_KY_GOI`):** `S0` quét `813` buffer blocks (`4.176 ms`); từ `S1`–`S3` chuyển sang Index-Only Scan trên `idx_dkg_hoivien_active` chỉ còn **`8` blocks** (`0.0365–0.0415 ms`).
2. **`Q03` (`CHECK_IN` theo `MaHoiVien`):** `S0` quét tuần tự `4,070` blocks (`13.28 ms`); `S1` dùng `idx_ci_hoivien_thoigian` giảm còn **`9` blocks** (`0.0545 ms`). Ở `S2`/`S3` (partition theo `ThoiGianVao`), thiếu khóa partition trong `WHERE` nên quét `24` blocks qua các partition (`0.0675–0.0785 ms`) và planning time tăng từ `0.1245 ms` lên `0.4405–0.4775 ms`.
3. **`Q04` (Tổng hợp check-in tháng):** `S0`–`S2` phải quét & tổng hợp toàn bộ `350,426` dòng (`3,992` blocks ở `S0/S1`, `3,284` blocks ở `S2`, `~523–532 ms`). `S3` đọc trực tiếp `mv_thong_ke_checkin_thang` (`144` dòng) chỉ tốn **`4` blocks** (`0.064 ms`).
4. **`Q05` (Mật độ chi nhánh):** `S0` đọc `3,993` blocks (`12.15 ms`); `S1`–`S3` dùng `idx_ci_thoigian_chinhanh` giảm xuống **`11` blocks** (`0.3645–0.3855 ms`).
5. **`Q06` & `Q07` (Doanh thu `HOA_DON`):** `S0`–`S2` quét `1,268` blocks (`Q06`) và `173`–`1,269` blocks (`Q07`); `S3` đọc `mv_doanh_thu_thang_chinhanh` giảm xuống **`8` blocks** (`0.141 ms`) và **`4` blocks** (`0.072 ms`).
6. **`Q08` (Tổng chi tiêu hội viên):** `S0` đọc `1,274` blocks (`7.617 ms`); `S1`–`S3` dùng `idx_hd_hoivien_paid` còn **`13` blocks** (`0.052–0.058 ms`).

