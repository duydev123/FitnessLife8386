# Báo cáo Triển khai Schema Xác thực (`step8_auth_schema.sql`)

- **Nhánh:** `fix/database-integration`
- **Tệp migration:** `database/step8_auth_schema.sql`
- **Quyết định áp dụng:** `DEC-07` (Tách schema xác thực khỏi `HOI_VIEN` và `NHAN_VIEN`)

## 1. Tóm tắt Thiết kế & Đối tượng đã tạo
1. **5 bảng mới:**
   - `TAI_KHOAN`: Tài khoản đăng nhập cốt lõi (`Email` chuẩn hóa lowercase + unique index `uq_taikhoan_email_lower`, `PasswordHash` nullable cho OAuth-only, `VaiTro` 5 vai trò hợp lệ, `MaHoiVien`, `MaNhanVien`, `CK_TK_LienKet`).
   - `OAUTH_LIEN_KET`: Liên kết nhà cung cấp OAuth (`NhaCungCap IN ('google')`, `UQ_OAUTH_Provider_User`).
   - `TOKEN_XAC_THUC`: Token xác thực email (`EMAIL_VERIFY`) và đặt lại mật khẩu (`PASSWORD_RESET`) lưu dạng `TokenHash` dùng một lần (`DaSuDungLuc`).
   - `PHIEN_DANG_NHAP`: Quản lý phiên đăng nhập và xoay vòng refresh token (`RefreshTokenHash`, `ThuHoiLuc`, `LyDoThuHoi`) — cần thiết vì JWT access token là stateless, không thể thu hồi tức thì nếu thiếu bảng phiên.
   - `THIET_BI_KIOSK`: Định danh thiết bị Kiosk gắn cố định với một `MaChiNhanh` và `CuaKiemSoat` (`DeviceSecretHash`).
2. **Trigger:** `trg_auth_normalize_taikhoan` (`fn_auth_normalize_taikhoan()`) chuẩn hóa `Email` và tự động thu hồi toàn bộ phiên đang mở trong `PHIEN_DANG_NHAP` khi `TAI_KHOAN.TrangThai` chuyển sang `'Tạm khóa'`.
3. **5 Stored Procedure `SECURITY DEFINER SET search_path = public, pg_temp`:**
   - `sp_auth_dang_ky_hoi_vien`: Ép cứng `VaiTro = 'member'` và `TrangThai = 'Chờ xác thực'`, chống leo thang đặc quyền.
   - `sp_auth_xac_thuc_token`: Khóa dòng `FOR UPDATE` xử lý tiêu thụ token một lần đồng thời.
   - `sp_auth_lien_ket_hoi_vien`: Chỉ cho phép liên kết `HOI_VIEN` khi tài khoản đã `EmailDaXacThuc = TRUE` và `TrangThai = 'Hoạt động'`.
   - `sp_auth_xoay_refresh_token`: Xoay vòng refresh token nguyên tử; nếu phát hiện tái sử dụng token cũ đã thu hồi (`TOKEN_REUSE_DETECTED`), tự động thu hồi toàn bộ phiên của tài khoản.
   - `sp_auth_thu_hoi_phien`: Thu hồi phiên khi đăng xuất.
4. **Role DB riêng:** `fitnesslife_auth` (`NOLOGIN`), cách ly hoàn toàn khỏi `fitnesslife_app` và `fitnesslife_hq`.

## 2. Phân tách Trách nhiệm Database vs Backend
- **Database đảm bảo:** Duy nhất `Email` không phân biệt hoa thường, duy nhất `OAUTH` provider/sub, khóa ngoại hợp lệ, tiêu thụ token một lần dưới tải đồng thời, thu hồi phiên khi khóa tài khoản hoặc tái sử dụng refresh token, và cách ly quyền đọc hash/token.
- **Backend phải triển khai (`BACKEND_IMPLEMENTATION_REQUIRED`):** Băm mật khẩu (`bcrypt`/`argon2`), băm token/secret (`SHA-256`), xác thực Google ID Token, gửi email OTP/link, cấp phát JWT (`sub`, `role`, `branchId`), và kiểm tra khớp `Email` + `SDT`/`CCCD` trước khi gọi `sp_auth_lien_ket_hoi_vien`.

