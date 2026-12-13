# FINAL INDEPENDENT REVIEW — FITNESSLIFE8386 (BƯỚC 5 & BƯỚC 6)

- **Vai trò đánh giá:** Senior PostgreSQL Database Engineer & Database Performance Reviewer
- **Nhánh đánh giá:** `feat/hoang-optimization-benchmark` (base `e2eb407`)
- **Ngày review:** 2026-12-03

---

## 1. Executive Summary
- Sau khi đối chiếu trực tiếp mã nguồn, 64 file Actual Execution Plan (`.json`/`.txt`), số liệu raw CSV/JSON và chạy bổ sung bộ kiểm thử độc lập ([test_review_verification.py](file:///C:/FitnessLife/FitnessLife8386/database/step5_optimization/tests/test_review_verification.py)), toàn bộ triển khai Bước 5 và Bước 6 của Hoàng được xác nhận **chính xác, trung thực về số liệu, có bằng chứng Execution Plan đầy đủ và tuân thủ tuyệt đối Team Work Isolation**.
- **Kết luận cuối cùng:** **READY FOR PR** (với lưu ý quy trình review nhóm đối với `03_partition_check_in.sql` và loại trừ thư mục thực nghiệm `hoang_dependencies/` khỏi PR chính thức).

---

## 2. Verified Results (Đối chiếu trực tiếp từ `benchmark_summary.csv` & Execution Plans)

| Query ID | Kịch bản | S0 (ms) | S1 (ms) | S2 (ms) | S3 (ms) | Improvement (S0→S3) | Speedup | S0 Hit | S3 Hit |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Q01** | Kiểm tra hiệu lực gói tập | 4,670 | 0,028 | 0,026 | 0,035 | +99,25% | 133,4x | 837 | 8 |
| **Q02-TX** | Check-in Committed TX (`n=100`) | 0,586 | 0,324 | 0,270 | 0,419 | +28,50% | 1,4x | - | - |
| **Q03** | Tra cứu lịch sử check-in | 36,508 | 0,039 | 0,123 | 0,128 | +99,65% | 285,2x | 4.114 | 30 |
| **Q04** | Thống kê check-in theo tháng | 804,871 | 873,797 | 550,931 | 0,051 | +99,99% | 15.781,8x | 4.033 | 4 |
| **Q05** | Hiện diện tại chi nhánh | 27,064 | 0,529 | 0,527 | 0,543 | +97,99% | 49,8x | 4.034 | 13 |
| **Q06** | Doanh thu theo tháng | 77,706 | 47,270 | 48,522 | 0,121 | +99,84% | 642,2x | 1.280 | 8 |
| **Q07** | Doanh thu theo chi nhánh | 23,983 | 8,671 | 8,918 | 0,067 | +99,72% | 357,9x | 1.281 | 4 |
| **Q08** | Tổng chi tiêu hội viên | 13,672 | 0,040 | 0,043 | 0,045 | +99,67% | 303,8x | 1.286 | 13 |

### Giải thích các kết quả bất thường bằng Actual Execution Plan
1. **Q04 (`804,871 ms` → `873,797 ms` → `550,931 ms` → `0,051 ms`):**
   - Trong `S0_baseline_Q04.txt` và `S1_index_Q04.txt`, khoảng năm 2026 khớp **285.315 / 350.000 dòng (81,5%)**, nên Planner chọn `Seq Scan on check_in` (`shared hit=4033`) ở cả S0 và S1. Nút cổ chai chính là `Sort` cho `COUNT(DISTINCT MaHoiVien)` tràn `work_mem = 4MB` xuống đĩa (`Sort Method: external merge Disk: 12680kB`, `temp read=1585 written=1591`). Dao động I/O tạm (`temp read/write`) giải thích chênh lệch `804 ms` vs `873 ms`.
   - Tại **S2** (`S2_partition_Q04.txt`), Partition Pruning loại bỏ các partition 2024–2025, giảm `shared hit` từ `4.033` xuống `3.252`, rút ngắn còn `550,931 ms` (nhưng vẫn còn `external merge Disk: 12680kB`).
   - Tại **S3**, `mv_thong_ke_checkin_thang` loại bỏ hoàn toàn việc quét 285k dòng và external sort → `0,051 ms` (`shared hit=4`, `temp=0`).
2. **Q03 chậm hơn ở S2 (`0,123 ms`) so với S1 (`0,039 ms`):**
   - `S1_index_Q03.txt` chỉ quét 1 B-tree index (`shared hit=14`, `Planning Time=0,132 ms`). `S2_partition_Q03.txt` quét khoảng 6 tháng nên phải duyệt 7 partition (`check_in_2026_06`..`12`, trong đó 4 partition trả về 0 dòng), làm `shared hit` tăng lên `30` và `Planning Time` lên `0,553 ms`.
3. **Q02 ở S3 (`0,139 ms` / `0,419 ms`) so với S2 (`0,117 ms` / `0,270 ms`):**
   - S3 không thêm bất kỳ trigger hay index nào lên `CHECK_IN`. Chênh lệch `0,022 ms` (22 micro-giây) nằm trong biên độ dao động lập lịch CPU/OS bình thường ở ngưỡng sub-millisecond.

---

## 3. Critical Issues
- **Không phát hiện Critical Issue** về sai lệch kết quả, mất dữ liệu, vi phạm Team Isolation hay làm giả benchmark.

---

## 4. High / Medium / Low Issues

| ID | Mức độ | Mô tả | Bằng chứng / Trạng thái |
|---|---|---|---|
| **REV-01** | **Medium** | `TRUNCATE CHECK_IN` hoặc `DROP/DETACH PARTITION` trước đó chưa tự đồng bộ `CHECK_IN_GLOBAL_ID` | **ĐÃ KHẮC PHỤC:** Bổ sung `trg_checkin_truncate_global_id` (`AFTER TRUNCATE`), `fn_hoang_detach_partition_checkin`, `fn_hoang_drop_partition_checkin` và `fn_hoang_reconcile_checkin_global_id` trong `07_partition_maintenance.sql`. Kiểm thử `TRUNCATE`/`DETACH`/`DROP` đều đạt **PASS**. |
| **REV-02** | **Medium** | `DELETE FROM CHECK_IN WHERE MaCheckIn = ...` (không kèm `ThoiGianVao`) tại S2/S3 tăng từ `0,214 ms` (S0) lên `1,888 ms` (S2) | Vì PK trên partitioned table là `(MaCheckIn, ThoiGianVao)`, thiếu `ThoiGianVao` buộc planner quét 29 partition PK index. Khuyến nghị truyền kèm `ThoiGianVao` khi xóa. |
| **REV-03** | **Medium** | `AUD-07` trong `step3_hoadon_hang.sql` (Huy) không lọc năm hiện tại cho `TongChiTieuNam` | Thống nhất mức **Medium** như `AUDIT_REPORT.md`; giữ nguyên READ-ONLY theo quy tắc Isolation và ghi trong `INTEGRATION_NOTES.md`. |

---

## 5. Benchmark Validity
- Cùng dataset (779.509 dòng, `CREATE DATABASE ... TEMPLATE`), cùng cấu hình PostgreSQL 16.4, cùng tham số truy vấn.
- **Result Equivalence:** SHA-256 fingerprint của S0, S1, S2, S3 khớp **100%** trên toàn bộ Q01, Q03, Q04, Q05, Q06, Q07, Q08.
- **Warm-up & Repeats:** 3 warm-up + 10 measured runs (`EXPLAIN (ANALYZE, BUFFERS, SETTINGS, FORMAT JSON)`), không giữ dữ liệu test sau khi đo (`rollback` / cleanup `CI_BENCH_%`).
- **Load Test Check-in:** Đo end-to-end transaction latency bao gồm `COMMIT` (`1, 5, 10, 20, 50` clients), 0% lỗi, p95 ở 50 clients = `9,57 ms < 50 ms`. Lưu ý: đây là DB-to-driver latency trên localhost, không bao gồm HTTP/API network hop của tầng ứng dụng.

---

## 6. Data Integrity
- Kiểm chứng đầy đủ trong [data_integrity_report.json](file:///C:/FitnessLife/FitnessLife8386/database/step6_benchmark/results/S0_baseline/data_integrity_report.json): `0` orphan FK trên 28 đường dẫn, `0` duplicate, `0` sai lệch thuộc tính suy diễn/hóa đơn, `0` trigger bị tắt, `session_replication_role = origin`.
- Ghi nhận `>= 1.000` cặp check-in giao nhau của cùng hội viên trong dataset giả lập; Q05 đã xử lý đúng bằng `COUNT(DISTINCT MaHoiVien)`.

---

## 7. Partition Safety
- Kiểm chứng thực tế trong [test_partition_global_uniqueness.py](file:///C:/FitnessLife/FitnessLife8386/database/step5_optimization/tests/test_partition_global_uniqueness.py) và [test_review_verification.py](file:///C:/FitnessLife/FitnessLife8386/database/step5_optimization/tests/test_review_verification.py):
  - `CHECK_IN` (350.000) == `CHECK_IN_GLOBAL_ID` (350.000), `0` thiếu, `0` dư.
  - Trùng `MaCheckIn` giữa 2 partition, concurrent INSERT (`COMMIT` & `ROLLBACK`), `UPDATE MaCheckIn`, `UPDATE ThoiGianVao` chuyển partition, `DELETE`, Direct partition INSERT, tạo partition mới (`2027-04`), out-of-range (`check_in_default`), `TRUNCATE`, `DETACH`, `DROP` partition, FK (`23503`) và CHECK (`23514`) đều **PASS**.

---

## 8. Materialized View Correctness
- Kiểm chứng trong `test_review_verification.py`: trước khi refresh MV giữ giá trị cũ (`stale = true`); sau `INSERT` + `REFRESH MATERIALIZED VIEW CONCURRENTLY` (`195,056 ms`) tăng đúng `+1.000.000`; sau hủy hóa đơn + refresh giảm đúng `-1.000.000`.
- **Chiến lược refresh đề xuất:** Chạy `REFRESH MATERIALIZED VIEW CONCURRENTLY` định kỳ mỗi 5–15 phút (hoặc cuối ngày) qua cron/scheduler vì chi phí chỉ ~`0,82 s` cho cả 2 MV và không khóa đọc.

---

## 9. Storage & Write Overhead
- **Storage:** S0 (`123,153 MB`) → S1 (`173,231 MB`, `+40,66%`) → S2 (`206,653 MB`, gồm `CHECK_IN_GLOBAL_ID = 28,016 MB`) → S3 (`206,934 MB`, gồm `MV = 0,172 MB`, tổng overhead `+68,03%`). Không cộng trùng partition.
- **Write Latency (Median S0 → S3):**
  - `INSERT CHECK_IN`: `0,366 ms` → `0,336 ms` (dao động sub-ms; mean `1,995 → 0,761 ms`).
  - `INSERT+PAY HOA_DON`: `6,257 ms` → `6,439 ms` (`+2,91%`).
  - `DELETE CHECK_IN`: `0,214 ms` (S0) → `0,228 ms` (S1) → `1,888 ms` (S2) → `1,799 ms` (S3) (khi xóa không kèm `ThoiGianVao`).

---

## 10. Team Isolation & 11. Reproducibility
- `git status -s`: chỉ có file mới trong 4 thư mục của Hoàng (`hoang_dependencies/`, `hoang_docs/`, `step5_optimization/`, `step6_benchmark/`).
- `git diff --check`: sạch, không sửa `table.sql`, không sửa file Huy/Duỹ/Khánh, không có credentials hay database dump.
- `EXECUTION_GUIDE.md` và các runner Python dùng đường dẫn tương đối (`Path(__file__).resolve()`), có thể tái lập trên máy khác.

---

## 12. Definition of Done & 13. Final Verdict
- Toàn bộ các hạng mục bắt buộc của Bước 5 & Bước 6 đã có bằng chứng thực thi thực tế và đạt chuẩn.
- **Final Verdict:** **READY FOR PR** *(tách `hoang_dependencies/` ra khỏi PR chính thức và review `03_partition_check_in.sql` cùng nhóm trước khi merge `main`)*.

