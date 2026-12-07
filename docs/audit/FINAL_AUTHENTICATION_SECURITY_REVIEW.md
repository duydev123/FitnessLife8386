# Đánh giá Bảo mật Xác thực Độc lập (`FINAL_AUTHENTICATION_SECURITY_REVIEW.md`)

- **Đối tượng kiểm tra:** `database/step8_auth_schema.sql` (`TAI_KHOAN`, `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, `PHIEN_DANG_NHAP`, `THIET_BI_KIOSK`, `trg_auth_normalize_taikhoan`, 5 thủ tục `sp_auth_*`).
- **Kết quả kiểm thử runtime:** **19/19 PASS** trên `fitnesslife_p24_auth_test`.

## Điểm đã được PostgreSQL thực thi chặt chẽ
1. **Chuẩn hóa & duy nhất Email:** `uq_taikhoan_email_lower` + `trg_auth_normalize_taikhoan` chặn trùng email không phân biệt hoa thường (`23505`).
2. **Chống leo thang vai trò:** `sp_auth_dang_ky_hoi_vien` ép `VaiTro = 'member'`, `TrangThai = 'Chờ xác thực'`; `CK_TK_LienKet` chặn liên kết chéo `MaHoiVien`/`MaNhanVien` (`23514`).
3. **Liên kết hồ sơ hội viên & OAuth:** `sp_auth_lien_ket_hoi_vien` từ chối nếu `EmailDaXacThuc = FALSE` hoặc `TrangThai <> 'Hoạt động'` (`42501`), ngăn tự động liên kết chỉ bằng email chưa xác thực; `UQ_OAUTH_Provider_User` chặn trùng Google `sub` (`23505`).
4. **Token một lần & đồng thời:** `sp_auth_xac_thuc_token` dùng khóa `FOR UPDATE`; kiểm thử 2 luồng song song cho đúng 1 luồng `OK` và 1 luồng `TOKEN_ALREADY_USED`.
5. **Xoay vòng Refresh Token & Khóa tài khoản:** `sp_auth_xoay_refresh_token` phát hiện tái sử dụng token đã thu hồi và lập tức thu hồi toàn bộ phiên đang mở (`TOKEN_REUSE_DETECTED`); đặt `TrangThai = 'Tạm khóa'` kích hoạt trigger thu hồi phiên (`ACCOUNT_DISABLED`).
6. **Cách ly Kiosk:** `THIET_BI_KIOSK.MaChiNhanh` ràng buộc `NOT NULL REFERENCES CHI_NHANH`.

## Hạng mục thuộc Trách nhiệm Backend Tương lai (`BACKEND_IMPLEMENTATION_REQUIRED`)
- Băm mật khẩu (`bcrypt`/`argon2`), băm `SHA-256` token/secret, xác minh chữ ký Google ID Token (`email_verified = true`), gửi email OTP/reset, đối chiếu `Email` + `SDT`/`CCCD` trước khi gọi `sp_auth_lien_ket_hoi_vien`, và xử lý thu hồi phiên sau `PASSWORD_RESET` (gọi `UPDATE PHIEN_DANG_NHAP SET ThuHoiLuc = CURRENT_TIMESTAMP`).

