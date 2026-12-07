# Báo cáo Kiểm thử Hồi quy Phase 2.4 (`PHASE_2_4_REGRESSION_REPORT.md`)

- **Môi trường kiểm thử:** Docker PostgreSQL `16.16 (Debian 16.16-1.pgdg13+1)` (`fitnesslife-postgres-audit`, `127.0.0.1:5434`).
- **Tất cả lệnh SQL chạy với `ON_ERROR_STOP=1`.**

## 1. Kiểm thử Cài đặt, Nâng cấp & Idempotency
| Database cô lập | Kịch bản | Múi giờ | Kết quả |
|---|---|---|---|
| `fitnesslife_p24_auth_test` | Cài đặt mới (`table.sql` -> `step3_*` -> `step7_*` -> `step8_auth_schema.sql`) + chạy lại `step8_auth_schema.sql` | `Etc/UTC` | **PASS** (0 lỗi) |
| `fitnesslife_p24_b_test` | Cài đặt mới đến `step9_ui_database_alignment.sql` | `Etc/UTC` | **PASS** (0 lỗi) |
| `fitnesslife_p24_upgrade` | Nâng cấp từ dataset 779k+ dòng (`fitnesslife_fix_utc`) -> `step5_*` (`02`, `05`, `07`) -> `step7_*` -> `step8` -> `step9` -> chạy lại `step8` & `step9` | `Etc/UTC` & `Asia/Ho_Chi_Minh` | **PASS** (`HOI_VIEN=75000`, `HOA_DON=80000`, `CHECK_IN=350000`, `CHECK_IN_ACTIVE=826`, `DICH_VU_CHI_NHANH=192`) |

## 2. Kiểm thử Nghiệp vụ & Bảo mật Thực tế
- **Phase A5 (19/19 PASS):** Đăng ký chuẩn hóa lowercase, chống trùng email không phân biệt hoa thường (`23505`), chặn FK sai (`23503`), chặn leo thang vai trò `CK_TK_LienKet` (`23514`), **tiêu thụ token đồng thời 2 luồng** (1 thành công, 1 `TOKEN_ALREADY_USED`), chặn token hết hạn/dùng lại, chặn liên kết khi chưa xác thực email (`42501`), chặn trùng OAuth (`23505`), xoay vòng refresh token + thu hồi toàn bộ phiên khi tái sử dụng (`TOKEN_REUSE_DETECTED`), khóa tài khoản tự thu hồi phiên (`ACCOUNT_DISABLED`), cách ly Kiosk theo chi nhánh, và cách ly quyền `fitnesslife_app` vs `fitnesslife_auth` (`42501`).
- **Phase B (15/15 PASS):** `fitnesslife_hq` thực thi `sp_hq_*`; `fitnesslife_app` và `fitnesslife_auth` bị chặn `sp_hq_*` (`42501`); `fitnesslife_hq` bị chặn DML trực tiếp và bảng auth (`42501`); `Tiền mặt`/`VNPay`/`Thẻ` hợp lệ, `'Ví MoMo'` & `'Chuyển khoản'` bị từ chối (`23514`); `DICH_VU_CHI_NHANH` chặn trùng PK (`23505`), FK sai (`23503`), trạng thái sai (`22023`), DML trực tiếp (`42501`), và giữ nguyên quyền `DANG_KY_GOI` + `sp_checkin` khi tạm ngừng gói; `fn_tinh_hoa_hong_pt_thang()` giữ nguyên phân bổ hoa hồng trước & sau `sp_hq_dieu_chuyen_nhan_vien` (`CN01: 1 buổi = 50000`, `CN99: 1 buổi = 50000`).
- **Hồi quy Huy (`database/test_step3_hoadon_hang.sql`):** **12/12 PASS** (`TEST 1A`–`TEST 6B`) trên `fitnesslife_p24_huy`.
- **Hồi quy Hoàng (`fitnesslife_p24_upgrade`):**
  - `350000` dòng `CHECK_IN` partition duy nhất (`DISTINCT MaCheckIn = 350000`), `0` sai lệch `mv_thong_ke_checkin_thang` và `mv_doanh_thu_thang_chinhanh`.
  - `REFRESH MATERIALIZED VIEW CONCURRENTLY` thành công dưới múi giờ `Asia/Ho_Chi_Minh`.
  - Lưu ý: Hai script Python cũ (`test_partition_global_uniqueness.py`, `test_review_verification.py`) hardcode cổng `54399` nên không kết nối trực tiếp tới Docker `5434`; phần tương đương đã được xác minh trực tiếp bằng SQL trên `fitnesslife_p24_upgrade`. Phần cuối `regression_test.sql` gọi hàm tạm đã nghỉ hưu `fn_hoang_checkin_nhanh` bị `CHECK_IN_ACTIVE` chặn đúng như thiết kế Phase 2.3.
- **Toàn vẹn Seed (`E4` trên `fitnesslife_p24_upgrade`):** `TON_KHO < 0`: `0`, `HinhThucThanhToan` ngoài 3 giá trị chuẩn: `0`, `SoBuoiConLai < 0`: `0`, `CHECK_IN_ACTIVE` (`826`) khớp `CHECK_IN WHERE ThoiGianRa IS NULL` (`826`).

