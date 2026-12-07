# Phương pháp Thực nghiệm Benchmark Cuối cùng (`FINAL_BENCHMARK_METHODOLOGY.md`)

- **Kiến trúc 4 giai đoạn (`S0` -> `S1` -> `S2` -> `S3`):**
  - **`S0` (Baseline):** Toàn bộ ràng buộc, trigger, Auth, `sp_checkin`/`sp_checkout`, `F-03`; `CHECK_IN` dạng bảng thường (không partition), không có 5 index tùy chọn của `02_create_indexes.sql`, không có Materialized View.
  - **`S1` (Indexed):** `S0` + 5 chỉ mục covering/partial từ `02_create_indexes.sql`.
  - **`S2` (Partitioned):** `S1` + `CHECK_IN` phân vùng theo tháng (`03_partition_check_in.sql` + `07_partition_maintenance.sql`).
  - **`S3` (Materialized Views):** `S2` + `mv_thong_ke_checkin_thang` và `mv_doanh_thu_thang_chinhanh` (`05_reporting_views.sql`).
- **Ngữ nghĩa đồng nhất:** `Q02` dùng `CALL public.sp_checkin(...)` trong giao dịch rollback sạch; `Q05` dùng `CHI_NHANH.SucChua`; `Q01, Q03, Q04, Q06, Q07, Q08` dùng cùng SQL (riêng `S3` dùng `s3_reporting/Q04, Q06, Q07` đọc MV).
- **Giao thức đo:** `3` lần warm-up + `30` lần đo thực tế bằng `EXPLAIN (ANALYZE, BUFFERS, SETTINGS, FORMAT JSON)` (warm-cache trong Docker PostgreSQL `16.16`).

