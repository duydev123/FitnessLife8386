# Báo cáo Kết quả Benchmark S0–S3 (`FINAL_S0_S3_BENCHMARK_REPORT.md`)

Nguồn: `database/step6_benchmark/results/final/query-performance/query_summary.csv` (`30` lần đo sau `3` lần warm-up).

| Workload | `S0` median (ms) | `S1` median (ms) | `S2` median (ms) | `S3` median (ms) | Stage tốt nhất | Speedup (`S0`/Best) | Cải thiện (%) |
|---|---:|---:|---:|---:|---|---:|---:|
| `Q01` (Kiểm tra gói hiệu lực) | 4.176 | 0.0415 | **0.0365** | 0.038 | `S2` | **114.41x** | +99.13% |
| `Q02` (`sp_checkin` chính thức) | 1.5868 | 1.5261 | **1.2817** | 1.2954 | `S2` | **1.24x** | +19.23% |
| `Q03` (Lịch sử check-in hội viên) | 13.2825 | **0.0545** | 0.0785 | 0.0675 | `S1` | **243.72x** | +99.59% |
| `Q04` (Thống kê check-in tháng) | 530.872 | 523.301 | 532.095 | **0.064** | `S3` | **8,294.88x** | +99.99% |
| `Q05` (Mật độ chi nhánh) | 12.1455 | 0.3855 | **0.3645** | 0.366 | `S2` | **33.32x** | +97.00% |
| `Q06` (Doanh thu tháng toàn chuỗi) | 40.864 | 39.3845 | 38.6415 | **0.141** | `S3` | **289.82x** | +99.65% |
| `Q07` (Doanh thu theo chi nhánh) | 15.5985 | 10.045 | 9.8195 | **0.072** | `S3` | **216.65x** | +99.54% |
| `Q08` (Tổng chi tiêu hội viên) | 7.617 | 0.058 | 0.057 | **0.052** | `S3` | **146.48x** | +99.32% |

## Ghi nhận Quan sát Trung thực (bao gồm điểm chậm đi ở `S2`)
- **`Q03` (`S1 -> S2`):** `0.0545 ms -> 0.0785 ms` (`planning_time`: `0.1245 ms -> 0.4775 ms`) vì phải quét qua metadata nhiều partition tháng khi truy vấn theo `MaHoiVien` không có điều kiện `ThoiGianVao`.
- **`Q04` (`S1 -> S2`):** `523.301 ms -> 532.095 ms` (`planning_time`: `0.152 ms -> 0.664 ms`) vì thống kê toàn lịch sử 28 tháng không được partition pruning, chỉ tăng tốc vượt bậc ở **`S3`** (`0.064 ms`) nhờ Materialized View.

