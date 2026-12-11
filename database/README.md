# FitnessLife8386 — Database Architecture & Installation Guide

Thư mục `database/` được tổ chức theo chức năng để phục vụ cài đặt chuẩn, bảo trì, benchmark hiệu năng vật lý (`S0`–`S3`), kiểm thử hồi quy và nộp đồ án.

---

## 1. Cấu trúc thư mục

```text
database/
├── install.sql                  # Entry point cài đặt duy nhất (17 bước chuẩn)
├── README.md                    # Tài liệu hướng dẫn & bảng ánh xạ file
├── schema/                      # DDL nền tảng, xác thực & mở rộng schema
├── business/                    # Triggers, functions & stored procedures nghiệp vụ
├── security/                    # Phân quyền tối thiểu, idempotency & QR anti-replay
├── optimization/                # Indexes (S1), Partitioning (S2) & Materialized Views (S3)
├── seed/                        # Seed dữ liệu dev, test tối thiểu & benchmark quy mô lớn
├── benchmark/                   # Bộ truy vấn Q01–Q08, runners, charts & kết quả thực nghiệm
├── tests/                       # Bộ kiểm thử SQL & Python regression/security
├── hoang_dependencies/          # Tài liệu tham chiếu phụ thuộc trước đây
└── hoang_docs/                  # Báo cáo tối ưu & benchmark chuyên sâu
```

---

## 2. Chức năng từng file & Thứ tự cài đặt chuẩn (17 bước trong `install.sql`)

Chạy một lệnh duy nhất từ `database/` (hoặc truyền `-f database/install.sql`):

```bash
psql -v ON_ERROR_STOP=1 -U <admin_user> -d <target_db> -f database/install.sql
```

| Thứ tự | File mới | Chức năng chính |
|---|---|---|
| `[1/17]` | `schema/01_base_tables.sql` | Tạo toàn bộ bảng nghiệp vụ cốt lõi, PK, FK, `CHECK` constraints |
| `[2/17]` | `business/01_invoice_loyalty_activation.sql` | Triggers tính thành tiền, bảo vệ hóa đơn đã thanh toán, điểm thưởng, kích hoạt gói |
| `[3/17]` | `business/02_pt_booking_commission.sql` | Đặt/đổi/hủy lịch PT, chống trùng lịch (`EXCLUDE`), hoa hồng PT & lịch sử công tác |
| `[4/17]` | `optimization/02_create_indexes.sql` | Tạo bộ B-Tree/Composite indexes cho giai đoạn `S1` |
| `[5/17]` | `optimization/03_partition_check_in.sql` | Chuyển `CHECK_IN` sang phân vùng theo tháng (`S2`) + `CHECK_IN_GLOBAL_ID` |
| `[6/17]` | `optimization/05_reporting_views.sql` | Tạo Materialized Views `mv_thong_ke_checkin_thang`, `mv_doanh_thu_thang_chinhanh` (`S3`) |
| `[7/17]` | `optimization/07_partition_maintenance.sql` | Hàm/trigger bảo trì partition tương lai & đồng bộ `CHECK_IN_GLOBAL_ID` |
| `[8/17]` | `business/03_branch_checkin_capacity.sql` | Sức chứa chi nhánh, `CHECK_IN_ACTIVE`, `sp_checkin` & `sp_checkout` |
| `[9/17]` | `business/04_inventory_transfer_procedures.sql` | Thủ tục atomic thanh toán/hủy hóa đơn sản phẩm & chuyển kho (`sp_*_phieu_chuyen_kho`) |
| `[10/17]` | `security/01_least_privilege_roles.sql` | Tạo NOLOGIN roles (`fitnesslife_app`, `fitnesslife_migrator`, ...) & phân quyền tối thiểu |
| `[11/17]` | `schema/02_auth_tables_and_procedures.sql` | 5 bảng Auth (`TAI_KHOAN`, `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, `PHIEN_DANG_NHAP`, `THIET_BI_KIOSK`), `fitnesslife_auth` |
| `[12/17]` | `schema/03_branch_service_and_hq_role.sql` | Bảng `DICH_VU_CHI_NHANH`, role `fitnesslife_hq` & các `sp_hq_*` |
| `[13/17]` | `business/05_inventory_threshold_and_pt_rules.sql` | Ngưỡng cảnh báo tồn kho (`NguongCanhBao`), trạng thái dịch vụ chi nhánh, `sp_doi_lich_hen_pt` |
| `[14/17]` | `business/06_membership_ranking_policy.sql` | Chính sách `UNRANKED` (`MaHang = NULL`, 0%), `SILVER` (5M/5%), `GOLD` (15M/10%), `PLATINUM` (30M/15%) |
| `[15/17]` | `business/07_hq_catalog_and_mv_procedures.sql` | `sp_hq_xoa_*` (safe delete) & `sp_hq_lam_moi_bao_cao_mv` |
| `[16/17]` | `security/02_checkout_idempotency.sql` | Bảng `CHECKOUT_IDEMPOTENCY` chống tạo trùng đơn khi retry/tải lại/song song |
| `[17/17]` | `security/03_qr_pass_anti_replay.sql` | Bảng `QR_PASS_TOKEN` cấp phát QR động dùng một lần, TTL 5 phút, chống replay |

### Các file hỗ trợ trong `optimization/`
- `optimization/01_index_inventory.sql`: Thống kê index hiện có trước tối ưu.
- `optimization/06_refresh_summary.sql`: Script làm mới Materialized Views định kỳ.
- `optimization/08_rollback.sql`: Script rollback các bước tối ưu vật lý nếu cần.

---

## 3. Hướng dẫn Seed dữ liệu

- **Development seed (khuyến nghị cho chạy web app)**:
  ```bash
  python database/seed/development/seed_dev.py --verify
  ```
- **Minimal test data (SQL nhẹ)**:
  ```bash
  psql -U fitnesslife -d <target_db> -f database/seed/seed_minimal_test_data.sql
  ```
- **Large-scale Benchmark seed (779k+ bản ghi, 350k `CHECK_IN`)**:
  ```bash
  python database/seed/seed_benchmark_data.py --host 127.0.0.1 --port 5434 --dbname <bench_db> --user fitnesslife
  ```

---

## 4. Hướng dẫn chạy Benchmark & Tests

- **Benchmark (`benchmark/`)**:
  - Truy vấn chuẩn `Q01`–`Q08` nằm tại `database/benchmark/queries/`.
  - Runners Python (`run_benchmark.py`, `run_final_benchmark.py`, `run_concurrency.py`, `run_storage.py`, `run_write_performance.py`, `generate_charts.py`) và toàn bộ kết quả thực nghiệm (`results/`, `charts/`) được giữ nguyên vẹn tại `database/benchmark/`.
- **Database Tests (`tests/`)**:
  - `tests/test_invoice_loyalty_triggers.sql`: Kiểm thử trigger hóa đơn & hạng hội viên.
  - `tests/regression_partition_views.sql`: Kiểm thử hồi quy partition & Materialized Views.
  - `tests/test_partition_global_uniqueness.py`: Kiểm thử `CHECK_IN_GLOBAL_ID` & đồng thời.
  - `tests/test_optimization_review.py`: Kiểm thử an toàn partition & refresh MV `CONCURRENTLY`.
  - `tests/test_phase_a_auth.py`, `tests/test_phase_b_alignment.py`, `tests/test_phase243_rules.py`, `tests/test_f03_rescheduling.py`.

---

## 5. Bảng ánh xạ tên file cũ → tên file mới

| Đường dẫn cũ (`database/...`) | Đường dẫn mới (`database/...`) |
|---|---|
| `table.sql` | `schema/01_base_tables.sql` |
| `step8_auth_schema.sql` | `schema/02_auth_tables_and_procedures.sql` |
| `step9_ui_database_alignment.sql` | `schema/03_branch_service_and_hq_role.sql` |
| `step3_hoadon_hang.sql` | `business/01_invoice_loyalty_activation.sql` |
| `step3_vd02_vd05.sql` | `business/02_pt_booking_commission.sql` |
| `step7_branch_checkin.sql` | `business/03_branch_checkin_capacity.sql` |
| `step7_inventory_procedures.sql` | `business/04_inventory_transfer_procedures.sql` |
| `step10_final_business_rules.sql` | `business/05_inventory_threshold_and_pt_rules.sql` |
| `step11_membership_ranking_policy.sql` | `business/06_membership_ranking_policy.sql` |
| `step12_hq_procedures.sql` | `business/07_hq_catalog_and_mv_procedures.sql` |
| `step7_security_hardening.sql` | `security/01_least_privilege_roles.sql` |
| `step13_checkout_idempotency.sql` | `security/02_checkout_idempotency.sql` |
| `step14_qr_pass_security.sql` | `security/03_qr_pass_anti_replay.sql` |
| `step4_seed_data.py` | `seed/seed_benchmark_data.py` |
| `step6_test_data.sql` | `seed/seed_minimal_test_data.sql` |
| `step5_optimization/` | `optimization/` |
| `step6_benchmark/` | `benchmark/` |
| `test_step3_hoadon_hang.sql` | `tests/test_invoice_loyalty_triggers.sql` |
| `step5_optimization/tests/regression_test.sql` | `tests/regression_partition_views.sql` |
| `step5_optimization/tests/test_partition_global_uniqueness.py` | `tests/test_partition_global_uniqueness.py` |
| `step5_optimization/tests/test_review_verification.py` | `tests/test_optimization_review.py` |
| `readme.md` | `README.md` |
