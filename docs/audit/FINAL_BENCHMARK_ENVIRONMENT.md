# Môi trường Thực nghiệm Benchmark (`FINAL_BENCHMARK_ENVIRONMENT.md`)

Số liệu trích xuất trực tiếp từ `database/step6_benchmark/results/final/environment/environment.json`:

- **Hệ điều hành host:** `Windows-11-10.0.26300-SP0`, `12` CPU logical cores.
- **PostgreSQL Container:** `fitnesslife-postgres-audit` — `16.16 (Debian 16.16-1.pgdg13+1)`, cổng `127.0.0.1:5434`.
- **Cấu hình PostgreSQL (đồng nhất cho cả `S0`–`S3`):**
  - `shared_buffers`: `128MB`
  - `work_mem`: `4MB`
  - `effective_cache_size`: `4GB`
  - `max_connections`: `100`
  - `timezone`: `Etc/UTC`
  - `server_encoding`: `UTF8`
- **Ghi chú môi trường:** Thử nghiệm chạy ở chế độ warm-cache sau `VACUUM ANALYZE` ở mỗi giai đoạn.

