# 12 — PERFORMANCE REGRESSION REPORT

- Các bản sửa lỗi ở Phase 1–6 không làm thay đổi cấu trúc index, partition `CHECK_IN`, hay materialized views (`mv_thong_ke_checkin_thang`, `mv_doanh_thu_thang_chinhanh`).
- Toàn bộ benchmark artifacts cũ trong `database/step6_benchmark/` được bảo toàn nguyên vẹn (`Q01`–`Q08` S0→S3 trong `benchmark_summary.csv`).
- Thêm `LIMIT 200`/`500`/`100` trên các truy vấn danh sách (`listBranchInvoices`, `checkInsToday`, `getCareLists`, `listSubscriptions`) giúp ngăn chặn full-scan tải dữ liệu quá lớn về trình duyệt.

