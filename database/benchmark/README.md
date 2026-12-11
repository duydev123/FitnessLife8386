# STEP 6 — BENCHMARK & VERIFICATION (HOÀNG)

Thư mục này chứa bộ truy vấn Q01–Q08, script chạy benchmark, kiểm thử đồng thời, đo dung lượng, đo write overhead, raw execution plans và biểu đồ thực tế.

## Runners (`runners/`)
- `validate_data.py` — Kiểm tra toàn vẹn dữ liệu sau khi seed.
- `run_benchmark.py` — Chạy Q01–Q08 (3 warm-up + 10 measured runs) với `EXPLAIN (ANALYZE, BUFFERS, SETTINGS, FORMAT JSON)` và kiểm tra result fingerprint.
- `run_concurrency.py` — Load test check-in ở các mức 1, 5, 10, 20, 50 concurrent clients.
- `run_storage.py` — Đo dung lượng bảng, index, partition và Materialized Views.
- `run_write_performance.py` — Đo chi phí ghi (INSERT `CHECK_IN`, INSERT+PAY `HOA_DON`).
- `generate_charts.py` — Xuất biểu đồ PNG chất lượng cao từ số liệu thực nghiệm.

