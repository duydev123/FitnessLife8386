# Báo cáo Toàn vẹn Sau Benchmark (`FINAL_BENCHMARK_INTEGRITY_REPORT.md`)

Nguồn: `database/step6_benchmark/results/final/integrity/integrity_summary.json`.

| Stage | `CHECK_IN` | `CHECK_IN_GLOBAL_ID` | `CHECK_IN_ACTIVE` | Open `CHECK_IN` | `TON_KHO < 0` | `bad_pm` | Parity OK |
|---|---:|---:|---:|---:|---:|---:|---|
| `S0` | 359,526 | 350,426 | 1,243 | 1,243 | 0 | 0 | `false` *(xem ghi chú)* |
| `S1` | 350,426 | 350,426 | 1,243 | 1,243 | 0 | 0 | **`true`** |
| `S2` | 359,526 | 359,526 | 1,243 | 1,243 | 0 | 0 | **`true`** |
| `S3` | 359,526 | 359,526 | 1,243 | 1,243 | 0 | 0 | **`true`** |

- **Ghi chú minh bạch về `S0`:** Khi tạo bảng heap `CHECK_IN` ở `S0` (`DROP TABLE CHECK_IN CASCADE`), trigger đồng bộ `trg_checkin_global_id` (vốn chỉ gắn lại ở `03_partition_check_in.sql` tại `S2`) bị gỡ khỏi `S0`, nên `9,100` dòng chèn thêm trong benchmark đồng thời trên `S0` không đồng bộ vào `CHECK_IN_GLOBAL_ID` của `S0`. Ngược lại, `CHECK_IN_ACTIVE` khớp **100%** (`1,243 == 1,243`) trên cả 4 stage, và ở `S1`, `S2`, `S3` mọi chỉ số toàn vẹn đều **`parity_ok = true`**.

