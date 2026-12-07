# Hợp đồng Tích hợp Backend cho Phân hệ Xác thực (`Phase A`)

- **Pool kết nối DB:** Tầng Auth Express sử dụng pool kết nối riêng với user đăng nhập thuộc group role `fitnesslife_auth` (tách biệt khỏi `fitnesslife_app` và `fitnesslife_hq`).
- **Hợp đồng Endpoint & Thủ tục PostgreSQL:**
  1. `POST /api/auth/register`: Backend băm mật khẩu (`bcrypt`/`argon2`), sinh token ngẫu nhiên & băm `SHA-256` -> gọi `CALL sp_auth_dang_ky_hoi_vien(...)` -> gửi email xác thực.
  2. `POST /api/auth/verify-email`: Backend băm `SHA-256` token nhận được -> gọi `CALL sp_auth_xac_thuc_token(p_TokenHash, 'EMAIL_VERIFY', ...)`.
  3. `POST /api/auth/login`: Truy vấn `TAI_KHOAN` qua `fitnesslife_auth` bằng `LOWER(TRIM(Email))`, kiểm tra `TrangThai = 'Hoạt động'` và `PasswordHash`, ghi nhận phiên mới vào `PHIEN_DANG_NHAP`, cấp Access JWT (`userId`, `role`, `branchId`, `displayName`) + Refresh Token.
  4. `POST /api/auth/oauth/google`: Xác thực Google ID Token (`sub`, `email_verified = true`), tra cứu `OAUTH_LIEN_KET` hoặc tạo `TAI_KHOAN` (`PasswordHash = NULL`, `EmailDaXacThuc = TRUE`, `TrangThai = 'Hoạt động'`).
  5. `POST /api/auth/complete-profile`: Yêu cầu JWT `member`, thu thập đầy đủ `HoTen`, `Email`, `SDT`, `NgaySinh`, `CCCD`, `GioiTinh` (`UIDEC-05`), tạo `HOI_VIEN` (hoặc đối chiếu `HOI_VIEN` quầy khớp `Email` + `SDT`/`CCCD`) rồi gọi `CALL sp_auth_lien_ket_hoi_vien(p_MaTaiKhoan, p_MaHoiVien)`.
  6. `POST /api/auth/refresh`: Băm Refresh Token -> gọi `CALL sp_auth_xoay_refresh_token(...)`.
  7. `POST /api/auth/logout`: Gọi `CALL sp_auth_thu_hoi_phien(p_MaPhien, 'LOGOUT')`.
  8. `POST /api/kiosk/auth`: Đối chiếu `MaThietBi` + `DeviceSecretHash` trong `THIET_BI_KIOSK` (`TrangThai = 'Hoạt động'`), trả JWT `role: 'kiosk'` gắn cố định `branchId = MaChiNhanh`.

