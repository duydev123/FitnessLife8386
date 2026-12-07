# Báo cáo Bảo mật Phân hệ Xác thực (`step8_auth_schema.sql`)

## 1. Mô hình Phân quyền & Cách ly Role
- **`PUBLIC`:** Bị thu hồi toàn bộ quyền trên 5 bảng xác thực, hàm trigger và 5 Stored Procedure xác thực.
- **`fitnesslife_app` (nghiệp vụ POS/Member/PT/Branch):** Không có quyền `SELECT`, `INSERT`, `UPDATE`, `DELETE` trên 5 bảng xác thực và không có quyền `EXECUTE` trên các thủ tục `sp_auth_*`. Không thể đọc `PasswordHash`, `TokenHash`, `RefreshTokenHash`, `DeviceSecretHash` hay sửa `VaiTro`.
- **`fitnesslife_hq` (quản trị HQ):** Không có quyền truy cập 5 bảng xác thực và thủ tục `sp_auth_*`.
- **`fitnesslife_auth` (`NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT`):**
  - Được cấp quyền trên 5 bảng xác thực và `EXECUTE` trên 5 thủ tục `sp_auth_*`.
  - Chỉ được cấp `SELECT` trên các cột tra cứu tối thiểu của `HOI_VIEN (MaHoiVien, HoTen, Email, SDT, CCCD)`, `NHAN_VIEN (MaNhanVien, MaChiNhanh, HoTen, Email, LoaiNhanVien)`, `CHI_NHANH (MaChiNhanh, TenChiNhanh, TrangThai)`.
  - Không có quyền ghi trên `TON_KHO`, `HOA_DON`, `CHECK_IN`, `DANG_KY_GOI`, `LICH_HEN_PT`.

## 2. Cơ chế Chống Tấn công Đã kiểm chứng
- **Chống leo thang đặc quyền:** `sp_auth_dang_ky_hoi_vien` luôn ép `VaiTro = 'member'` và `TrangThai = 'Chờ xác thực'`. Ràng buộc `CK_TK_LienKet` chặn gán `MaNhanVien` cho `member` hoặc gán `MaHoiVien` cho nhân viên.
- **Chống dùng lại token đồng thời:** `sp_auth_xac_thuc_token` khóa dòng bằng `FOR UPDATE`; chỉ 1 luồng đồng thời thành công, các luồng còn lại nhận `TOKEN_ALREADY_USED`.
- **Phát hiện đánh cắp Refresh Token:** `sp_auth_xoay_refresh_token` nếu nhận `RefreshTokenHash` đã có `ThuHoiLuc IS NOT NULL` sẽ lập tức thu hồi toàn bộ phiên đang mở của `MaTaiKhoan` với lý do `TOKEN_REUSE_DETECTED`.
- **Khóa tài khoản:** Cập nhật `TAI_KHOAN.TrangThai = 'Tạm khóa'` kích hoạt `trg_auth_normalize_taikhoan` thu hồi ngay toàn bộ phiên hoạt động.

