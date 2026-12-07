# Báo cáo Triển khai Đồng bộ Giao diện – Cơ sở dữ liệu (`step9_ui_database_alignment.sql`)

- **Nhánh:** `fix/database-integration`
- **Tệp migration:** `database/step9_ui_database_alignment.sql`
- **Quyết định áp dụng:** `UIDEC-01` đến `UIDEC-08`

## Tóm tắt Triển khai theo Quyết định
1. **`UIDEC-01` (Giữ nguyên 3 phương thức thanh toán):** Giữ nguyên `HOA_DON.HinhThucThanhToan IN ('Tiền mặt', 'VNPay', 'Thẻ')`, không thêm `Ví MoMo` hay `Chuyển khoản`.
2. **`UIDEC-02` (Giữ nguyên trạng thái chuyển kho):** Giữ nguyên `PHIEU_CHUYEN_KHO.TrangThai IN ('Chờ duyệt', 'Đang chuyển', 'Hoàn thành', 'Hủy')` và 4 thủ tục `sp_*_phieu_chuyen_kho`.
3. **`UIDEC-03` (Dịch vụ theo chi nhánh):** Tạo bảng `DICH_VU_CHI_NHANH (MaChiNhanh, MaGoi, TrangThai, NgayCapNhat)` + backfill `'Đang hoạt động'` cho toàn bộ cặp `(CHI_NHANH, GOI_DICH_VU)` hiện có (192 dòng trên dataset 12x16) + thủ tục `sp_cap_nhat_trang_thai_dich_vu_chi_nhanh` (`SECURITY DEFINER`). Không thu hồi quyền `DANG_KY_GOI` đã thanh toán hay quyền check-in liên chi nhánh khi tạm ngừng gói.
4. **`UIDEC-04` (Chính sách tích điểm chỉ đọc):** Giữ nguyên công thức `FLOOR(ThanhTien / 100000)` (`100.000 VNĐ = 1 điểm`) trong `fn_capnhat_diem_hang_hoivien()`.
5. **`UIDEC-05` (Trường bắt buộc hội viên):** Giữ nguyên `HOI_VIEN.GioiTinh NOT NULL` và `HOI_VIEN.Email NOT NULL`; cập nhật đặc tả UI cho 3 form.
6. **`UIDEC-06` (Role HQ riêng biệt & SP bảo vệ):** Tạo role `fitnesslife_hq` (`NOLOGIN`) và 10 Stored Procedure `SECURITY DEFINER SET search_path = public, pg_temp` cho quản trị `CHI_NHANH`, `GOI_DICH_VU`, `SAN_PHAM`, `HANG_HOI_VIEN`, `NHAN_VIEN`, `LICH_SU_CONG_TAC` (đặc biệt `sp_hq_dieu_chuyen_nhan_vien` đóng lịch sử cũ ở `v_ts - INTERVAL '1 second'` để tránh chồng lấn và bảo toàn hoa hồng PT trước/sau điều chuyển).
7. **`UIDEC-07` (Lương & hoa hồng động):** Tái sử dụng `fn_tinh_hoa_hong_pt_thang(p_Thang, p_Nam, p_DonGiaHoaHong DEFAULT 50000)` + `NHAN_VIEN.MucLuongCoBan`; không thêm `CHOT_LUONG_THANG`.
8. **`UIDEC-08` (API Check-in/out dùng chung):** Thống nhất `POST /api/checkin` và `POST /api/checkin/checkout` cho cả `kiosk`, `front_desk` và `branch_manager` cùng gọi `sp_checkin` / `sp_checkout`.

