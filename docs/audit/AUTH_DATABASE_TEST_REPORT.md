# Báo cáo Kiểm thử Runtime Phân hệ Xác thực (`Phase A5`)

- **Môi trường:** Docker PostgreSQL `16.16` (`fitnesslife-postgres-audit`, `127.0.0.1:5434`), database cô lập `fitnesslife_p24_auth_test`.
- **Cài đặt:** Chạy tuần tự `table.sql` -> `step3_*` -> `step7_*` -> `step8_auth_schema.sql` với `ON_ERROR_STOP=1` — **0 lỗi**.

## Kết quả 19 Kịch bản Kiểm thử Thực tế trên PostgreSQL
| STT | Kịch bản kiểm thử | Kết quả | Mã SQLSTATE / Ghi chú |
|---|---|---|---|
| 1 | `01_register_normalized_member` | **PASS** | `Email` chuẩn hóa lowercase, `VaiTro='member'`, `TrangThai='Chờ xác thực'` |
| 2 | `02_duplicate_email_case_insensitive` | **PASS** | Bị chặn với `23505` (`USER1@example.COM` trùng `user1@example.com`) |
| 3 | `03_invalid_profile_fk` | **PASS** | Bị chặn với `23503` (FK `HOI_VIEN` không tồn tại) |
| 4 | `04a_member_with_nhanvien_blocked` | **PASS** | Bị chặn với `23514` (`CK_TK_LienKet`) |
| 5 | `04b_staff_without_nhanvien_blocked` | **PASS** | Bị chặn với `23514` (`CK_TK_LienKet`) |
| 6 | `05_concurrent_token_consumption` (2 luồng song song) | **PASS** | Đúng 1 luồng thành công (`OK`), 1 luồng bị từ chối (`TOKEN_ALREADY_USED`) |
| 7 | `06_token_reuse_rejected` | **PASS** | Trả về `TOKEN_ALREADY_USED` |
| 8 | `07_expired_token_rejected` | **PASS** | Trả về `TOKEN_EXPIRED` |
| 9 | `08a_unverified_link_blocked` | **PASS** | Bị chặn với `42501` (chưa xác thực email không được liên kết `HOI_VIEN`) |
| 10 | `08b_duplicate_member_account_blocked` | **PASS** | Bị chặn với `23505` (một `HOI_VIEN` chỉ có tối đa 1 `TAI_KHOAN`) |
| 11 | `09_duplicate_oauth_identity` | **PASS** | Bị chặn với `23505` (`UQ_OAUTH_Provider_User`) |
| 12 | `10_refresh_rotation_and_reuse_revoke` | **PASS** | Xoay vòng thành công; dùng lại token cũ thu hồi cả `PH002` (`TOKEN_REUSE_DETECTED`) |
| 13 | `11_disabled_account_revokes_session` | **PASS** | `TrangThai = 'Tạm khóa'` thu hồi phiên (`ACCOUNT_DISABLED`) |
| 14 | `12a_kiosk_invalid_branch` | **PASS** | Bị chặn với `23503` |
| 15 | `12b_kiosk_registered_cn01` | **PASS** | Gắn `KSK01` vào `CN01` thành công |
| 16 | `13a_app_blocked_select_taikhoan` | **PASS** | `fitnesslife_app` bị chặn với `42501` |
| 17 | `13b_app_blocked_select_token` | **PASS** | `fitnesslife_app` bị chặn với `42501` |
| 18 | `13c_app_blocked_exec_auth_sp` | **PASS** | `fitnesslife_app` bị chặn với `42501` |
| 19 | `14a_auth_role_can_query_auth_and_lookup` & `14b_auth_role_blocked_from_ton_kho` | **PASS** | `fitnesslife_auth` đọc được bảng auth + lookup tối thiểu, bị chặn `TON_KHO` (`42501`) |

> **Giới hạn pha DB (`BACKEND_IMPLEMENTATION_REQUIRED`):** Gửi email OTP/reset thật, xác minh Google ID Token và băm mật khẩu (`bcrypt`/`argon2`) thuộc trách nhiệm tầng Backend Express ở pha tiếp theo.

