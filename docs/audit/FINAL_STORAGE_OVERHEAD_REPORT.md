# Báo cáo Chi phí Lưu trữ (`FINAL_STORAGE_OVERHEAD_REPORT.md`)

Nguồn: `database/step6_benchmark/results/final/storage/storage_summary.csv`.

| Stage | Data size (MB) | Index size (MB) | Registry size (MB) | MV size (MB) | Total DB size (MB) | Overhead vs S0 (MB) |
|---|---:|---:|---:|---:|---:|---:|
| `S0` | 98.80 | 63.69 | 31.71 | 0.00 | 172.88 | 0.00 |
| `S1` | 98.80 | 114.05 | 31.71 | 0.00 | 223.25 | +50.37 |
| `S2` | 99.67 | 122.88 | 39.64 | 0.00 | 233.14 | +60.26 |
| `S3` | 99.67 | 122.88 | 39.64 | 0.19 | 233.33 | +60.45 |

- **Đánh đổi:** Thêm `+60.45 MB` (`+34.97%` so với `S0`, chủ yếu từ 5 covering/partial index `S1` = `+50.37 MB` và partition + registry `S2` = `+9.89 MB`, còn 2 MV chỉ tốn `0.19 MB`) để đổi lấy tốc độ đọc `Q01`–`Q08` tăng từ `33x` đến `8,294x`.

