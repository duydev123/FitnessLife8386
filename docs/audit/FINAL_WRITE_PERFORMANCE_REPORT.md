# Báo cáo Hiệu năng Ghi dữ liệu (`FINAL_WRITE_PERFORMANCE_REPORT.md`)

Nguồn: `database/step6_benchmark/results/final/write-performance/write_summary.csv` (`30` lần đo/stage, rollback sạch mỗi lần).

| Stage | Thao tác ghi | Median (ms) | P95 (ms) | Throughput ước tính (TPS) |
|---|---|---:|---:|---:|
| `S0` | `sp_checkin` + `sp_checkout` | 2.470 | 3.129 | 404.91 |
| `S1` | `sp_checkin` + `sp_checkout` | 2.114 | 2.434 | 473.07 |
| `S2` | `sp_checkin` + `sp_checkout` | 2.463 | 3.044 | 406.07 |
| `S3` | `sp_checkin` + `sp_checkout` | 2.275 | 2.709 | 439.50 |
| `S0` | Tạo `HOA_DON` + `sp_thanh_toan_hoa_don` | 7.508 | 8.542 | 133.20 |
| `S1` | Tạo `HOA_DON` + `sp_thanh_toan_hoa_don` | 7.842 | 8.877 | 127.52 |
| `S2` | Tạo `HOA_DON` + `sp_thanh_toan_hoa_don` | 7.696 | 9.240 | 129.94 |
| `S3` | Tạo `HOA_DON` + `sp_thanh_toan_hoa_don` | 7.815 | 8.752 | 127.96 |

- **Phân tích:** Việc thêm 2 partial index trên `HOA_DON` (`S1`) làm chi phí tạo & thanh toán hóa đơn tăng nhẹ `+4.45%` (`7.508 -> 7.842 ms`), hoàn toàn chấp nhận được; cặp `sp_checkin + sp_checkout` ổn định ở mức `2.1–2.5 ms` và chi phí làm mới MV (`~671 ms` `CONCURRENTLY`) được tách riêng định kỳ, không nằm trong giao dịch ghi thông thường.

