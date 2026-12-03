# BÁO CÁO BƯỚC 6: THỰC NGHIỆM & ĐÁNH GIÁ HIỆU NĂNG (HOÀNG)

## 6.1. Môi trường & Phương pháp thực nghiệm
- **Môi trường:** Windows 11 (64-bit), Intel Core i5-13420H (8 Cores / 12 Threads), 15,71 GB RAM, PostgreSQL 16.4 cô lập cổng `54399` (`track_io_timing = on`, `shared_buffers = 128MB`, `work_mem = 4MB`).
- **Dataset đã kiểm chứng toàn vẹn:** 779.509 dòng (17 bảng, 0 orphan FK trên 28 đường dẫn FK, 0 sai lệch thuộc tính suy diễn/hóa đơn, `session_replication_role = origin`).
- **Quy trình đo:** 4 trạng thái `S0_baseline`, `S1_index`, `S2_partition`, `S3_summary` nhân bản đồng nhất qua `CREATE DATABASE ... TEMPLATE`. Mỗi truy vấn chạy 3 warm-up + 10 lần đo `EXPLAIN (ANALYZE, BUFFERS, SETTINGS, FORMAT JSON)` (warm-cache) và đối chiếu SHA-256 fingerprint kết quả.
- **Lưu ý về Buffer Metrics:** `Shared Hit Blocks` là block tìm thấy trong PostgreSQL `shared_buffers`; `Shared Read Blocks` là block đọc vào `shared_buffers` (có thể từ OS page cache). Số liệu lấy từ root plan node để không cộng trùng node con.

---

## 6.2. Tổng hợp kết quả Execution Time (Median, ms)

| Query ID | Kịch bản | S0 (ms) | S1 (ms) | S2 (ms) | S3 (ms) | Improvement (S0→S3) | Speedup |
|---|---|---:|---:|---:|---:|---:|---:|
| **Q01** | Kiểm tra hiệu lực gói tập | 4,670 | 0,028 | 0,026 | 0,035 | **+99,25%** | **133,4x** |
| **Q02** | Thực hiện check-in (EXPLAIN) | 0,364 | 0,109 | 0,117 | 0,139 | **+61,81%** | **2,6x** |
| **Q02-TX** | Check-in Committed TX (`n=100`) | 0,586 | 0,324 | 0,270 | 0,419 | **+28,50%** | **1,4x** |
| **Q03** | Tra cứu lịch sử check-in hội viên | 36,508 | 0,039 | 0,123 | 0,128 | **+99,65%** | **285,2x** |
| **Q04** | Thống kê check-in theo tháng | 804,871 | 873,797 | 550,931 | 0,051 | **+99,99%** | **15.781,8x** |
| **Q05** | Hội viên đang hiện diện tại chi nhánh | 27,064 | 0,529 | 0,527 | 0,543 | **+97,99%** | **49,8x** |
| **Q06** | Báo cáo doanh thu theo tháng | 77,706 | 47,270 | 48,522 | 0,121 | **+99,84%** | **642,2x** |
| **Q07** | Báo cáo doanh thu theo chi nhánh | 23,983 | 8,671 | 8,918 | 0,067 | **+99,72%** | **357,9x** |
| **Q08** | Tra cứu tổng chi tiêu hội viên | 13,672 | 0,040 | 0,043 | 0,045 | **+99,67%** | **303,8x** |

---

## 6.3. So sánh Buffer Accesses (S0 Baseline vs S3 Final)

| Query ID | Before Hit | Before Read | After Hit | After Read | Nhận xét |
|---|---:|---:|---:|---:|---|
| **Q01** | 837 | 0 | 8 | 0 | Giảm 99,0% block access nhờ `idx_dkg_hoivien_active` |
| **Q02** | 64 | 0 | 28 | 0 | Giảm 56,3% block access trong giao dịch check-in |
| **Q03** | 4.114 | 0 | 30 | 0 | Index-Only Scan trên các partition |
| **Q04** | 4.033 | 0 | 4 | 0 | Giảm 99,9% block access nhờ `mv_thong_ke_checkin_thang` |
| **Q05** | 4.034 | 0 | 13 | 0 | Giảm 99,7% block access nhờ Partition Pruning + `idx_ci_thoigian_chinhanh` |
| **Q06** | 1.280 | 0 | 8 | 0 | Giảm 99,4% block access nhờ `mv_doanh_thu_thang_chinhanh` |
| **Q07** | 1.281 | 0 | 4 | 0 | Giảm 99,7% block access nhờ `mv_doanh_thu_thang_chinhanh` |
| **Q08** | 1.286 | 0 | 13 | 0 | Index-Only Scan trên `idx_hd_hoivien_paid` |

---

## 6.4. Kiểm thử đồng thời & Partition Global Uniqueness

### 6.4.1. Check-in Load Test (`run_concurrency.py`)
| Clients | S0 TPS | S0 Median (ms) | S0 p95 (ms) | S2 TPS | S2 Median (ms) | S2 p95 (ms) | Error Rate | Trạng thái |
|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 1 | 801,27 | 0,63 | 1,56 | **826,67** | **0,46** | **0,91** | 0,0% | Đạt (< 50 ms) |
| 5 | 1.567,72 | 1,55 | 2,86 | **2.845,70** | **0,68** | **2,04** | 0,0% | Đạt (< 50 ms) |
| 10 | 2.063,54 | 1,30 | 2,98 | **2.316,38** | **0,81** | **2,69** | 0,0% | Đạt (< 50 ms) |
| 20 | 1.816,76 | 1,56 | 3,15 | **2.251,88** | **0,81** | 3,25 | 0,0% | Đạt (< 50 ms) |
| 50 | 1.508,27 | 1,38 | 12,03 | **1.786,26** | **1,00** | **9,57** | 0,0% | Đạt (< 50 ms) |

### 6.4.2. Kiểm thử tính duy nhất toàn cục `MaCheckIn` trên Partition (`test_partition_global_uniqueness.py`)
- `1_cross_partition_duplicate` (trùng `MaCheckIn` giữa `2026-11` và `2026-12`): **PASS** (`SQLSTATE 23505`).
- `2A_concurrent_insert_commit` (2 session INSERT trùng `MaCheckIn`, Session A `COMMIT`): Session B bị từ chối **PASS** (`SQLSTATE 23505`).
- `2B_concurrent_insert_rollback` (Session A `ROLLBACK`): Session B `COMMIT` **PASS** (`SQLSTATE 00000`).
- `3_update_cross_partition_move` (`UPDATE ThoiGianVao` từ `2026-11` sang `2026-12`): **PASS**.
- `4_rollback_clean_global_id` (`ROLLBACK` không để lại bản ghi mồ côi): **PASS**.

---

## 6.5. Dung lượng (Storage Overhead) & Chi phí ghi (Write Overhead)

| Thành phần | S0 (MB) | S1 (MB) | S2 (MB) | S3 (MB) | Overhead (S0→S3) |
|---|---:|---:|---:|---:|---:|
| `CHECK_IN` (Table) | 31,531 | 31,531 | 31,953 | 31,961 | +1,36% |
| `CHECK_IN` (Index) | 10,727 | 53,148 | 57,289 | 57,312 | +434,28% |
| `CHECK_IN_GLOBAL_ID` | 0,000 | 0,000 | 28,016 | 28,023 | +28,023 MB |
| Materialized Views | 0,000 | 0,000 | 0,000 | 0,172 | +0,172 MB |
| **Toàn bộ Database** | **123,153** | **173,231** | **206,653** | **206,934** | **+68,03%** |

| Nghiệp vụ ghi | S0 (ms) | S1 (ms) | S2 (ms) | S3 (ms) | Overhead (S0→S3) |
|---|---:|---:|---:|---:|---:|
| `INSERT CHECK_IN` (single, median) | 0,366 | 0,658 | 0,401 | 0,336 | **-8,20%** (dao động sub-ms; mean giảm `1,995 → 0,761 ms`) |
| `INSERT+PAY HOA_DON` (median) | 6,257 | 6,307 | 6,491 | 6,439 | **+2,91%** |

---

## 6.6. Kết luận & Trade-off
- Mục tiêu check-in **< 50 ms** đạt vững chắc (**p95 = 0,640 ms** đơn luồng và **9,57 ms** ở 50 concurrent clients).
- Partial + Covering Index (S1) tối ưu vượt trội cho các truy vấn OLTP (`Q01`, `Q03`, `Q05`, `Q08`).
- Materialized Views (S3) giải quyết triệt để các truy vấn tổng hợp diện rộng (`Q04` tăng tốc 15.781x, `Q06` 642x, `Q07` 357x) với dung lượng chỉ `0,172 MB` và thời gian refresh `CONCURRENTLY` dưới 1 giây (`693 ms` + `129 ms`).
- Bảo toàn tính duy nhất toàn cục của `MaCheckIn` trên bảng partitioned thông qua `CHECK_IN_GLOBAL_ID` hoàn toàn khả thi và an toàn đồng thời, đánh đổi thêm `28,023 MB` dung lượng lưu trữ.
