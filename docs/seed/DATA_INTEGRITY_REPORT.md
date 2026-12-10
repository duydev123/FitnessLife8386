# Data Integrity Report — FitnessLife8386 Development Seed

## 1. Kết quả kiểm tra tự động (`verify_seed.sql`)

Thực thi trực tiếp trên database `fitnesslife_dev` (`127.0.0.1:5434`, PostgreSQL 16):

```powershell
Get-Content database/seed/development/verify_seed.sql -Raw | docker exec -i fitnesslife-postgres-audit psql -U fitnesslife -d fitnesslife_dev
# Output: DO (exit code 0)
```

| Kiểm tra | Tiêu chí | Kết quả |
|---|---|---|
| Số lượng tối thiểu các bảng cốt lõi | `CHI_NHANH >= 12`, `HOI_VIEN >= 200`, `NHAN_VIEN >= 60`, `GOI_DICH_VU >= 16`, `SAN_PHAM >= 30`, `HOA_DON >= 500`, `DANG_KY_GOI >= 250`, `LICH_LAM_VIEC_PT >= 300`, `LICH_HEN_PT >= 200`, `CHECK_IN >= 5000`, `PHIEU_CHUYEN_KHO >= 30`, `THIET_BI_KIOSK >= 12` | **PASS** |
| Tồn kho âm | `SELECT COUNT(*) FROM TON_KHO WHERE SoLuongTon < 0` = 0 | **PASS** |
| Tổng tiền hóa đơn vs chi tiết | `HOA_DON.TongTien = SUM(CHI_TIET_SAN_PHAM.ThanhTien) + SUM(CHI_TIET_DICH_VU.ThanhTien)` | **PASS** |
| Đồng bộ `CHECK_IN_ACTIVE` | `CHECK_IN WHERE ThoiGianRa IS NULL` khớp hoàn toàn với `CHECK_IN_ACTIVE` (5 bản ghi) | **PASS** |
| Đồng bộ `CHECK_IN_GLOBAL_ID` | `COUNT(CHECK_IN) = COUNT(CHECK_IN_GLOBAL_ID)` (5,006 = 5,006) | **PASS** |
| Không trùng check-in đang mở theo hội viên | `GROUP BY MaHoiVien HAVING COUNT(*) > 1` = 0 | **PASS** |
| Tính hợp lệ toàn bộ constraints | `pg_constraint WHERE NOT convalidated` = 0 | **PASS** |
| Materialized Views đã refresh | `mv_thong_ke_checkin_thang` (81 dòng), `mv_doanh_thu_thang_chinhanh` (73 dòng) | **PASS** |

## 2. Kiểm tra Idempotency (chạy lại lần thứ hai)

- Chạy `python database/seed/development/seed_dev.py --verify` lần 1: `DEVELOPMENT_SEED_OK` + `VERIFY_SEED_OK` (exit code 0).
- Chạy `python database/seed/development/seed_dev.py --verify` lần 2 (và lần 3 sau cập nhật `HV0002`): `DEVELOPMENT_SEED_OK` + `VERIFY_SEED_OK` (exit code 0), không tạo bản ghi trùng lặp, không báo lỗi constraint.

## 3. Quy chuẩn nghiệp vụ đã tuân thủ

- Không tắt trigger hoặc constraint khi nạp dữ liệu.
- Sử dụng stored procedures chính thức (`sp_thanh_toan_hoa_don`, `sp_huy_hoa_don`, `sp_dat_lich_hen_pt`, `sp_tao_phieu_chuyen_kho`, `sp_xuat_phieu_chuyen_kho`, `sp_nhan_phieu_chuyen_kho`, `sp_huy_phieu_chuyen_kho`).
- Phương thức thanh toán chỉ sử dụng 3 giá trị hợp lệ: `Tiền mặt`, `VNPay`, `Thẻ`.
- Password hash sử dụng `scrypt` (`n=16384, r=8, p=1, dklen=64`) trùng khớp byte-for-byte với `server/src/utils/password.ts`.

