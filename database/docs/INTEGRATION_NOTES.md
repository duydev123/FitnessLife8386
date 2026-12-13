# INTEGRATION NOTES — HƯỚNG DẪN TÍCH HỢP VÀO NHÁNH CHÍNH (`main`)

## 1. Phân loại Deliverable của Hoàng
- **Deliverable chính thức (đưa vào PR Bước 5–6):**
  - `database/step5_optimization/*` (ngoại trừ việc cần nhóm review `03_partition_check_in.sql` trước khi áp dụng lên `main` vì có đổi PK `CHECK_IN` thành `(MaCheckIn, ThoiGianVao)`).
  - `database/step6_benchmark/*` (queries, runners, results, charts).
  - `database/hoang_docs/*`.
- **Không đưa vào PR chính thức (chỉ phục vụ thực nghiệm):**
  - `database/hoang_dependencies/*` (các hàm/bảng tạm cho Check-in, Hoa hồng PT, Overbooking PT, Sức chứa chi nhánh).

## 2. Thứ tự tích hợp đề xuất
1. Merge nhánh **Huy** (`feat/huy-physical-db`) vào `main` trước (cung cấp `step3_hoadon_hang.sql`, `step4_seed_data.py`).
2. Merge nhánh **Khánh** (chống Overbooking PT & Hoa hồng PT) vào `main`.
3. Rà soát & thống nhất các thay đổi schema:
   - Quyết định có thêm cột `SucChua` vào `CHI_NHANH` (`table.sql`) hay không.
   - Quyết định có áp dụng `03_partition_check_in.sql` (đổi PK `CHECK_IN` thành `(MaCheckIn, ThoiGianVao)`) lên `main` hay giữ nguyên `CHECK_IN` không phân vùng với các index ở `02_create_indexes.sql`.
4. Áp dụng `database/step5_optimization/02_create_indexes.sql` và `05_reporting_views.sql` (không xung đột với bất kỳ bảng/trigger nào).
5. Chạy lại `run_benchmark.py` và `regression_test.sql` sau khi tích hợp đủ code của Huy và Khánh.

## 3. Lưu ý phát hiện từ code thành viên khác (READ-ONLY)
- `database/step3_hoadon_hang.sql` (`fn_capnhat_diem_hang_hoivien`): hiện cộng dồn `TongChiTieuNam` cho mọi hóa đơn thanh toán mà chưa lọc `EXTRACT(YEAR FROM NgayLap) = EXTRACT(YEAR FROM CURRENT_DATE)` như trong `step4_seed_data.py`. Đề xuất Huy kiểm tra lại khi cập nhật hóa đơn năm cũ.

