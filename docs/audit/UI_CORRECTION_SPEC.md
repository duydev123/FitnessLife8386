# Đặc tả Hiệu chỉnh Giao diện Tương lai (`UI_CORRECTION_SPEC.md`)

> **Lưu ý:** Không sửa trực tiếp các tệp HTML gốc trong `design/stitch/**`. Tài liệu này là đặc tả bắt buộc khi triển khai ứng dụng React (`client/`).

1. **`UIDEC-01` — Phương thức thanh toán (`branch-invoices`, `member-store`, `frontdesk-pos`):**
   - **Loại bỏ** hoàn toàn tùy chọn `Ví MoMo` và `Chuyển khoản` khỏi bộ lọc, dữ liệu bảng và form thanh toán ở `branch-invoices`.
   - **Chỉ sử dụng 3 giá trị chuẩn:** `'Tiền mặt'`, `'VNPay'`, `'Thẻ'` (trên `member-store` hiển thị nhãn `VNPay QR` / `Thẻ ATM & Quốc tế` nhưng gửi API giá trị `'VNPay'` / `'Thẻ'`).
2. **`UIDEC-02` — Trạng thái phiếu chuyển kho (`branch-inventory`):**
   - Ánh xạ nhãn & nút hành động khớp 100% state machine DB:
     - `'Chờ duyệt'` -> nút `Xuất kho` (gọi `sp_xuat_phieu_chuyen_kho` -> `'Đang chuyển'`) hoặc `Hủy` (`sp_huy_phieu_chuyen_kho`).
     - `'Đang chuyển'` -> nút `Xác nhận nhận hàng` (gọi `sp_nhan_phieu_chuyen_kho` -> `'Hoàn thành'`) hoặc `Hủy & hoàn kho` (`p_HangDaHoanVeKho = TRUE`).
     - `'Hoàn thành'`, `'Hủy'` -> chỉ xem.
   - **Loại bỏ** bộ lọc/nhãn `'Đã duyệt'` và `'Hoàn tất'`.
3. **`UIDEC-03` & `DEC-10` — Trạng thái dịch vụ chi nhánh (`branch-operations-care`):**
   - Tab `Trạng thái dịch vụ` chỉ cho phép Quản lý chi nhánh chuyển đổi `'Đang hoạt động'` <-> `'Tạm ngừng'` tại chi nhánh của mình (hiển thị rõ lưu ý: *tạm ngừng chỉ chặn mua mới và đặt lịch PT mới tại chi nhánh đó; không thu hồi gói đã thanh toán, không hủy lịch đã đặt trước và không tự động hoàn tiền*).
   - `DEC-09` (**`branch-inventory`**): Bổ sung cột/ô cập nhật `Ngưỡng cảnh báo` (`NguongCanhBao >= 0`, nguyên) qua `PATCH /api/inventory/branches/:branchId/products/:productId/threshold`; hiển thị trạng thái dẫn xuất từ `v_ton_kho_chi_nhanh` (`Hết hàng`, `Sắp hết hàng`, `Bình thường`) và bộ lọc tương ứng.
4. **`UIDEC-04` — Chính sách tích điểm chỉ đọc (`hq-catalog`):**
   - Gỡ bỏ ô nhập chỉnh sửa `tf-points` (`Chính sách tích điểm`) trong `master-drawer` của tab `Hạng hội viên`; hiển thị nhãn chỉ đọc: `100.000 VNĐ = 1 điểm (tính tự động khi thanh toán hóa đơn)`.
5. **`UIDEC-05` — Trường bắt buộc hồ sơ hội viên:**
   - `auth/login` (`state-complete-profile`): Bổ sung select/radio `Giới tính *` (`'Nam'`, `'Nữ'`).
   - `frontdesk-members` (`register-member-dialog`): Bổ sung `Giới tính *` (`'Nam'`, `'Nữ'`) và `Email *` (regex email hợp lệ).
   - `frontdesk-pos` (`quick-register-dialog`): Bổ sung `Giới tính *` (`'Nam'`, `'Nữ'`) và `Email *`.
6. **`UIDEC-07` — Lương & Hoa hồng PT động (`hq-payroll-commission`):**
   - Giữ tính năng xem/lọc theo tháng, chi nhánh, nhân viên và xuất CSV/Excel. **Gỡ bỏ** modal/nút xác nhận đối soát/chốt bảng lương (`Đã đối soát` / `Chờ đối soát`).
7. **`UIDEC-08` — Check-in/out trên Front Desk (`frontdesk-members`):**
   - Bổ sung thao tác nhanh `Check-in` / `Check-out` ngay trên `frontdesk-members` (gọi chung `POST /api/checkin` và `POST /api/checkin/checkout` theo chi nhánh của Lễ tân).
8. **`UI-10` — Bảng ánh xạ Thứ trong tuần (`trainer-shifts`):**
   - `Thứ 2 -> 2`, `Thứ 3 -> 3`, `Thứ 4 -> 4`, `Thứ 5 -> 5`, `Thứ 6 -> 6`, `Thứ 7 -> 7`, `Chủ Nhật -> 8` (sửa `<option value="7">Chủ Nhật</option>` thành `8`).
9. **`UI-13` — Phân loại PT (`member-store`, `hq-catalog`):**
   - API filter và payload luôn truyền `'PT 1-1'` (khớp `GOI_DICH_VU.PhanLoaiDichVu`); nhãn nút UI có thể hiển thị `"PT"` hoặc `"PT 1-1"`.
10. **Trạng thái Loading & Error (`Phase D`):**
    - Bổ sung skeleton/spinner khi gọi API và banner lỗi có nút thử lại trên toàn bộ 20 màn hình khi chuyển từ mock JS sang API thật.

