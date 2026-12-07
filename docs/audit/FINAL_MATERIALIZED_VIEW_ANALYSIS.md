# Phân tích Materialized Views (`FINAL_MATERIALIZED_VIEW_ANALYSIS.md`)

1. **`mv_thong_ke_checkin_thang`** (`144` dòng, unique index `(Thang, MaChiNhanh)`):
   - Tối ưu `Q04` từ `532.095 ms` (`S2`) xuống **`0.064 ms`** (`S3`, **8,294.88x** so với `S0`), kết quả SHA-256 fingerprint `cb565347eda758db` khớp 100% bảng gốc.
2. **`mv_doanh_thu_thang_chinhanh`** (lọc `HOA_DON.TrangThai = 'Đã thanh toán'`, unique index `(Thang, MaChiNhanh, KenhLap)`):
   - Tối ưu `Q06` (`40.864 -> 0.141 ms`) và `Q07` (`15.5985 -> 0.072 ms`), fingerprint `b648ea8c3d180a79` và `0bf86a318cd29736` khớp 100% bảng gốc.
3. **Dung lượng & Chi phí làm mới (`storage_summary.csv`):**
   - Tổng dung lượng 2 MV chỉ **`0.19 MB`**.
   - Thời gian làm mới cả 2 MV: **Standard Refresh = `706.98 ms`**, **Concurrent Refresh (`CONCURRENTLY`, không khóa đọc) = `671.38 ms`**.
4. **Giới hạn độ tươi (Freshness):** MV không phản ánh dữ liệu thời gian thực trước khi refresh; chỉ dùng cho báo cáo tổng hợp theo tháng, không dùng cho biểu đồ theo giờ/ngày (`UI-11`). Cần cron job/endpoint ở Backend gọi `REFRESH MATERIALIZED VIEW CONCURRENTLY`.

