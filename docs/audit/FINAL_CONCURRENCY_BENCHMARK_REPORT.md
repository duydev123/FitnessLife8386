# Báo cáo Benchmark Đồng thời Cuối cùng (`FINAL_CONCURRENCY_BENCHMARK_REPORT.md`)

Nguồn: `database/step6_benchmark/results/final/concurrency/concurrency_summary.csv` (mỗi giao dịch là 1 cặp `CALL public.sp_checkin(...)` + `CALL public.sp_checkout(...)` commit thực tế).

| Stage | Clients | Attempted | Successful | TPS | Median (ms) | P95 (ms) | Unexpected Errors |
|---|---:|---:|---:|---:|---:|---:|---:|
| `S0` | 1 | 100 | 100 | 86.27 | 10.38 | 17.33 | 0.0% |
| `S0` | 5 | 500 | 500 | 138.65 | 34.03 | 47.72 | 0.0% |
| `S0` | 10 | 1000 | 1000 | 141.79 | 69.03 | 77.27 | 0.0% |
| `S0` | 25 | 2500 | 2500 | 123.04 | 180.86 | 239.23 | 0.0% |
| `S0` | 50 | 5000 | 5000 | 125.91 | 378.81 | 484.14 | 0.0% |
| `S2` | 1 | 100 | 100 | 137.62 | 6.63 | 9.15 | 0.0% |
| `S2` | 5 | 500 | 500 | 178.10 | 24.47 | 47.93 | 0.0% |
| `S2` | 10 | 1000 | 1000 | 178.37 | 51.27 | 81.26 | 0.0% |
| `S2` | 25 | 2500 | 2500 | 170.66 | 123.03 | 213.79 | 0.0% |
| `S2` | 50 | 5000 | 5000 | 193.98 | 250.66 | 287.30 | 0.0% |
| `S3` | 1 | 100 | 100 | 144.90 | 6.33 | 8.88 | 0.0% |
| `S3` | 5 | 500 | 500 | 181.87 | 24.10 | 37.77 | 0.0% |
| `S3` | 10 | 1000 | 1000 | 203.91 | 47.53 | 54.78 | 0.0% |
| `S3` | 25 | 2500 | 2500 | 198.59 | 122.58 | 139.13 | 0.0% |
| `S3` | 50 | 5000 | 5000 | 178.79 | 252.53 | 369.94 | 0.0% |

## Đánh giá Mục tiêu `P95 < 50 ms` (`M5`)
- **Đạt mục tiêu `P95 < 50 ms`:** Tại **L1 (1 client)** (`S0=17.33 ms`, `S2=9.15 ms`, `S3=8.88 ms`) và **L2 (5 clients)** (`S0=47.72 ms`, `S2=47.93 ms`, `S3=37.77 ms`), cũng như đơn lẻ `Q02 sp_checkin` (`S2 P95 = 1.653 ms`, `S3 P95 = 1.6258 ms`).
- **Vượt 50 ms từ L3 (10–50 clients):** Nguyên nhân là khóa `pg_advisory_xact_lock` theo chi nhánh `CN01` trong `sp_checkin` tuần tự hóa các luồng cùng quầy `CN01` kết hợp giới hạn CPU Docker; tỷ lệ lỗi kỹ thuật là **0.0%** ở mọi mức tải.

