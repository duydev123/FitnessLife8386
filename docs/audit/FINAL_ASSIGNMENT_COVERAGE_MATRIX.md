# Ma trận Bao phủ Yêu cầu Đồ án Thiết kế CSDL Vật lý (`FINAL_ASSIGNMENT_COVERAGE_MATRIX.md`)

| Bước đồ án gốc | Yêu cầu cốt lõi | Thành viên | Tệp triển khai | Tài liệu & Bằng chứng thô | Trạng thái & Việc còn lại |
|---|---|---|---|---|---|
| **Step 1 & 2** | Phân tích workload, ERD/EER, lược đồ quan hệ, DDL lõi (`17` bảng + mở rộng `25` bảng) | **Duỹ** | `database/table.sql`, `step7`–`step10` | `docs/database.md`, `FINAL_DATABASE_OBJECT_INVENTORY.md`, `01_DUY_ASSIGNMENT.md` | **Hoàn tất SQL**; Duỹ cập nhật ERD/Data Dictionary (`PENDING` duyệt) |
| **Step 3** | Ràng buộc nghiệp vụ phức tạp (Hóa đơn, Hạng/Điểm, PT `MaDangKy`, Hoa hồng, Điều chuyển, `DEC-09`/`10`, `F-03`) | **Huy & Khánh** | `step3_hoadon_hang.sql`, `step3_vd02_vd05.sql`, `step7_inventory_procedures.sql`, `step9`, `step10` | `test_step3_hoadon_hang.sql` (`12/12`), `F03_PT_RESCHEDULING_TEST_REPORT.md` (`22/22`) | **Hoàn tất SQL & Test**; chờ Huy/Khánh ký duyệt (`PENDING`) |
| **Step 4** | Sinh dữ liệu quy mô lớn (`779k+` dòng, `350k+` `CHECK_IN`, tương thích `UTC` & `Asia/Ho_Chi_Minh`) | **Huy** | `database/step4_seed_data.py` | `FINAL_SEED_INTEGRITY_REPORT.md`, `dataset_equivalence.json` | **Hoàn tất & Toàn vẹn 100%**; chờ Huy duyệt (`PENDING`) |
| **Step 5** | Tối ưu Index (`S1`), Partition `CHECK_IN` (`S2`), Materialized View (`S3`), Bảo mật `SEC-01` | **Hoàng** | `database/step5_optimization/*`, `step7_security_hardening.sql` | `FINAL_INDEX_JUSTIFICATION_REPORT.md`, `FINAL_PARTITIONING_ANALYSIS.md`, `FINAL_MATERIALIZED_VIEW_ANALYSIS.md` | **Hoàn tất & `0` rò rỉ `PUBLIC`**; chờ Hoàng duyệt (`PENDING`) |
| **Step 6** | Benchmark `S0`–`S3` (`Q01`–`Q08`), Storage, Write, Concurrency (`S0`–`S3` + Multi-branch), `10` Biểu đồ | **Hoàng** | `database/step6_benchmark/runners/run_final_benchmark.py`, `run_concurrency.py` | `results/final/` (`71+` tệp), `charts/final/` (`10` PNG), `FINAL_PHYSICAL_DATABASE_DESIGN_REPORT.md` | **Hoàn tất & Đã kiểm tra độc lập**; chờ Hoàng duyệt (`PENDING`) |

