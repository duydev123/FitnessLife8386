# Báo cáo Giới hạn & Bổ sung Benchmark (`FINAL_BENCHMARK_LIMITATIONS_REPORT.md`)

Tài liệu này tổng hợp kết quả đóng các giới hạn còn lại (`B-01` đến `B-06`) từ Phase 2.5:

1. **`B-01` — Đã bổ sung Benchmark Đồng thời `S1` (`concurrency_summary.csv`):**
   - Chạy đầy đủ `S1` (`L1=1`, `L2=5`, `L3=10`, `L4=25`, `L5=50` clients x `100` tx) với `sp_checkin` + `sp_checkout`:
     - `L1 (1)`: `130.82 TPS`, `median = 7.11 ms`, `p95 = 8.04 ms`, `err = 0.0%`
     - `L2 (5)`: `197.19 TPS`, `median = 23.48 ms`, `p95 = 35.96 ms`, `err = 0.0%`
     - `L3 (10)`: `204.51 TPS`, `median = 47.25 ms`, `p95 = 55.32 ms`, `err = 0.0%`
     - `L4 (25)`: `194.34 TPS`, `median = 121.65 ms`, `p95 = 167.98 ms`, `err = 0.0%`
     - `L5 (50)`: `199.44 TPS`, `median = 246.75 ms`, `p95 = 267.85 ms`, `err = 0.0%`
   - Đã cập nhật biểu đồ `07_concurrency_tps.png` và `08_concurrency_p95_vs_target.png` đủ cả `S0`, `S1`, `S2`, `S3`.
2. **`B-02` — Tính tương đương Duy nhất Toàn cục của `S0`:**
   - Ở `S0`, `CHECK_IN` là một bảng heap duy nhất nên `PRIMARY KEY (MaCheckIn)` (`check_in_pkey`) tự động đảm bảo duy nhất `MaCheckIn` toàn cục mà không cần `trg_checkin_global_id`. Ở `S2`/`S3`, `CHECK_IN` phân vùng theo `ThoiGianVao` nên khóa chính phải là `(MaCheckIn, ThoiGianVao)` và cần `CHECK_IN_GLOBAL_ID` + `trg_checkin_global_id` để giữ ngữ nghĩa duy nhất tương đương.
3. **`B-03` — So sánh Tranh chấp 1 Chi nhánh (`CN01`) vs Tải Đa Chi nhánh (`12` CN):**
   - Giữ nguyên số liệu `CN01` và chạy bổ sung tải phân tán đều qua 12 chi nhánh (`multi_branch_summary.csv`):
     - `MULTI S2` (`50` clients, `5,000` tx): **`1,303.68 TPS`**, `median = 31.80 ms`, **`P95 = 46.87 ms < 50 ms`**, `err = 0.0%`.
     - `MULTI S3` (`50` clients, `5,000` tx): **`1,245.33 TPS`**, `median = 33.23 ms`, **`P95 = 49.49 ms < 50 ms`**, `err = 0.0%`.
   - Chứng minh nút thắt `P95 > 50 ms` ở mức `10–50` clients trên `CN01` là do tuần tự hóa khóa `pg_advisory_xact_lock` trên cùng 1 chi nhánh, không phải lỗi index/partition.
4. **`B-04` — Số lần lặp đo đạc:**
   - `Q01`–`Q08` và `write-performance`: `3` warm-up + `30` lần đo lặp độc lập.
   - `concurrency` (`S0`–`S3` & `multi-branch`): `1` lượt chạy chuẩn mỗi mức (`100` đến `5,000` giao dịch/mức, tổng cộng hơn `25,000` giao dịch đồng thời với `0.0%` lỗi).
5. **`B-05` — So sánh Logical Buffer Accesses (`Shared Hit` + `Shared Read`):**
   - Toàn bộ dữ liệu nằm trong buffer pool warm-cache (`Shared Read Blocks = 0` trên mọi truy vấn đọc):
     - `Q01`: `S0 = 813` -> `S1/S2/S3 = 8` hits
     - `Q03`: `S0 = 4,070` -> `S1 = 9` -> `S2/S3 = 24` hits
     - `Q04`: `S0/S1 = 3,992` -> `S2 = 3,284` -> `S3 = 4` hits
     - `Q05`: `S0 = 3,993` -> `S1/S2/S3 = 11` hits
     - `Q06`: `S0/S1/S2 = 1,268` -> `S3 = 8` hits
     - `Q07`: `S0 = 1,269` -> `S1/S2 = 173` -> `S3 = 4` hits
     - `Q08`: `S0 = 1,274` -> `S1/S2/S3 = 13` hits
6. **`B-06` — Phụ thuộc Vận hành (`fn_dong_bo_tong_chi_tieu_nam()`):**
   - Được ghi nhận là tác vụ định kỳ Backend/Operations chạy lúc `00:05` ngày `01/01` hàng năm (`Asia/Ho_Chi_Minh`) bằng role `fitnesslife_migrator`; không triển khai scheduler trong pha DB này.

