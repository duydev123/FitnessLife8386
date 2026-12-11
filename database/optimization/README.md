# STEP 5 — PHYSICAL DATABASE OPTIMIZATION (HOÀNG)

Thư mục này chứa toàn bộ script tối ưu hóa vật lý (Index, Range Partitioning với bảo toàn định danh toàn cục `MaCheckIn`, Materialized Views, Maintenance & Rollback) trên PostgreSQL 16 cho dự án FitnessLife8386, **cô lập hoàn toàn** với `database/table.sql`.

## Thứ tự thực thi
1. `01_index_inventory.sql` — Kiểm kê index hiện có từ `table.sql`.
2. `02_create_indexes.sql` — Tạo 5 index (Partial + Covering B-tree) phục vụ Q01–Q08 -> Trạng thái **S1**.
3. `03_partition_check_in.sql` — Chuyển `CHECK_IN` sang Declarative Range Partitioning theo tháng (`ThoiGianVao`), đồng bộ bảng `CHECK_IN_GLOBAL_ID` + Trigger bảo toàn tính duy nhất toàn cục của `MaCheckIn` -> Trạng thái **S2**.
4. `05_reporting_views.sql` — Tạo Materialized Views (`mv_thong_ke_checkin_thang`, `mv_doanh_thu_thang_chinhanh`) có `UNIQUE INDEX` -> Trạng thái **S3**.
5. `06_refresh_summary.sql` — Làm mới Materialized Views bằng `REFRESH MATERIALIZED VIEW CONCURRENTLY`.
6. `07_partition_maintenance.sql` — Hàm `fn_hoang_tao_partition_checkin_thang(DATE)` tạo partition tháng mới.
7. `08_rollback.sql` — Gỡ bỏ các thành phần tối ưu.
