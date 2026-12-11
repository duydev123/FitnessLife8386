# 13 — PERFORMANCE REGRESSION REPORT

Đối chiếu trực tiếp từ `database/step6_benchmark/results/benchmark_summary.csv` và kiểm tra khả năng tái lập trên `fitnesslife_final_audit`:

## 1. Tóm tắt kết quả Benchmark S0 → S3 (`benchmark_summary.csv`, 10 runs, 3 warmups)
| Query | Mô tả | S0 Median (ms) | S1 Median (ms) | S2 Median (ms) | S3 Median (ms) | Mục tiêu `< 50ms` |
|---|---|---:|---:|---:|---:|---|
| `Q01` | Check membership | `4.67` | `0.0275` | `0.026` | `0.0355` | **Đạt** |
| `Q02` | Check-in write (`sp_checkin`) | `0.3645` | `0.109` | `0.117` | `0.139` | **Đạt** (`< 1ms` single-client) |
| `Q03` | Check-in history | `36.508` | `0.039` | `0.123` | `0.1275` | **Đạt** |
| `Q04` | Monthly check-in stats | `804.871` | `873.797` | `550.931` | **`0.051`** | **Đạt ở S3** (MV) |
| `Q05` | Branch occupancy | `27.0645` | `0.5295` | `0.527` | `0.5435` | **Đạt** |
| `Q06` | Monthly revenue | `77.7055` | `47.2705` | `48.522` | **`0.1215`** | **Đạt ở S3** (MV) |
| `Q07` | Branch revenue | `23.9835` | `8.6705` | `8.9185` | **`0.0665`** | **Đạt** |
| `Q08` | Member spending | `13.6725` | `0.04` | `0.0425` | `0.0455` | **Đạt** |

## 2. Lưu ý diễn giải hiệu năng & Concurrency
- Kết quả trên phân tách rõ giữa truy vấn đơn lẻ (`Q02` median `0.109–0.139 ms`) và tải đồng thời nhiều client / tranh chấp đơn chi nhánh (`CN01`) vs đa chi nhánh đã được ghi nhận trong `docs/audit/FINAL_CONCURRENCY_BENCHMARK_REPORT.md` và `FINAL_BENCHMARK_LIMITATIONS_REPORT.md`.
- Toàn bộ script tái lập (`step4_seed_data.py`, `step5_optimization/`, `step6_benchmark/runners/run_final_benchmark.py`, `install.sql`) hoạt động độc lập, không ghi đè dữ liệu benchmark cũ.

