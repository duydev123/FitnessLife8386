# SCREENSHOT CHECKLIST (HƯỚNG DẪN CHỤP ẢNH PGADMIN / EXPLAIN VISUALIZER)

Toàn bộ Actual Execution Plan (JSON & Text) đã được lưu tại `database/step6_benchmark/results/execution_plans/`. Mở pgAdmin 4 kết nối `127.0.0.1:54399` và chụp theo danh sách sau nếu cần chèn ảnh GUI:

| Screenshot ID | Query ID | Database State | SQL File | Nội dung cần hiển thị | Tên file ảnh đề xuất |
|---|---|---|---|---|---|
| **SCR-01** | Q01 | `s0` vs `s1` | `Q01_check_membership.sql` | Seq Scan (S0) vs Index Only Scan `idx_dkg_hoivien_active` (S1) | `scr01_q01_s0_vs_s1.png` |
| **SCR-02** | Q03 | `s0` vs `s1` | `Q03_check_in_history.sql` | Seq Scan 350k dòng (S0) vs Index Only Scan (S1) | `scr02_q03_s0_vs_s1.png` |
| **SCR-03** | Q05 | `s0` vs `s2` | `Q05_branch_occupancy.sql` | Partition Pruning chỉ quét `check_in_2026_11` + Index Only Scan | `scr03_q05_occupancy_pruning.png` |
| **SCR-04** | Q04 | `s0` vs `s3` | `s3_reporting/Q04_monthly_checkin_stats.sql` | Quét `mv_thong_ke_checkin_thang` (`0,051 ms`) | `scr04_q04_mv_s3.png` |
| **SCR-05** | Q06 | `s0` vs `s3` | `s3_reporting/Q06_monthly_revenue.sql` | Quét `mv_doanh_thu_thang_chinhanh` (`0,121 ms`) | `scr05_q06_mv_s3.png` |
| **SCR-06** | Q08 | `s0` vs `s1` | `Q08_member_spending.sql` | Seq Scan `HOA_DON` (S0) vs Index Only Scan `idx_hd_hoivien_paid` (S1) | `scr06_q08_s0_vs_s1.png` |
