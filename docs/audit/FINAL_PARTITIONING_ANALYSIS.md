# Phân tích Phân vùng Dữ liệu (`FINAL_PARTITIONING_ANALYSIS.md`)

- **Bảng phân vùng:** `public.CHECK_IN` (`PARTITION BY RANGE (ThoiGianVao)` theo từng tháng, kèm `CHECK_IN_GLOBAL_ID` giữ duy nhất `MaCheckIn` toàn cục và `CHECK_IN_ACTIVE` giữ duy nhất 1 phiên mở/hội viên).
- **Khi nào phân vùng có lợi:**
  - Truy vấn lọc theo khoảng thời gian (`Q05`, `sp_checkout` truyền `ThoiGianVao`) đạt partition pruning, `sp_checkin` (`Q02`) nhanh hơn nhẹ (`1.5261 ms -> 1.2817 ms`), và dễ bảo trì/lưu trữ dữ liệu cũ theo tháng (`07_partition_maintenance.sql` khóa `ACCESS EXCLUSIVE` và chặn xóa partition đang có session mở).
- **Khi nào phân vùng không giúp (hoặc chậm nhẹ):**
  - Truy vấn không có `ThoiGianVao` (`Q03`: `0.0545 -> 0.0785 ms`) hoặc quét toàn bộ lịch sử (`Q04`: `523.3 -> 532.1 ms`) tăng nhẹ `planning_time` do phải lập kế hoạch qua 29 partition.
- **Quyết định `HOA_DON`:** Giữ `HOA_DON` không partition vì chỉ có `80,000` dòng, nhiều khóa ngoại tham chiếu (`DANG_KY_GOI`, `CHI_TIET_*`), và bộ partial index ở `S1` + MV ở `S3` đã đáp ứng xuất sắc (`0.052–0.141 ms`).

