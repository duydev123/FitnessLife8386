# Development Seed Report — FitnessLife8386

## 1. Môi trường thực thi

- **Database mục tiêu:** `fitnesslife_dev`
- **Host / Port:** `127.0.0.1:5434` (Docker container `fitnesslife-postgres-audit`, PostgreSQL 16)
- **Timezone:** `Asia/Ho_Chi_Minh`
- **Nhánh làm việc:** `feat/hoang-module`
- **Cài đặt schema:** Đã được cài đặt từ `database/install.sql` (không chỉnh sửa schema, không vô hiệu hóa trigger/constraint, không tác động tới các database audit/benchmark hiện có).

## 2. Cấu trúc bộ Development Seed

Thư mục `database/seed/development/`:

- `database/seed/development/README.md` — Hướng dẫn cài đặt và chạy seed.
- `database/seed/development/requirements.txt` — Dependency (`psycopg2-binary`).
- `database/seed/development/seed_config.py` — Cấu hình kết nối, đọc `DEV_SEED_PASSWORD`, hash `scrypt` (`n=16384, r=8, p=1, dklen=64`) tương thích 100% với `server/src/utils/password.ts`, và helper `sha256_hex`.
- `database/seed/development/seed_business.py` — Seed dữ liệu nghiệp vụ tiếng Việt với random seed cố định, ngày tháng tương đối theo ngày hiện tại của database, sử dụng stored procedure chính thức (`sp_thanh_toan_hoa_don`, `sp_huy_hoa_don`, `sp_dat_lich_hen_pt`, `sp_tao_phieu_chuyen_kho`, `sp_xuat_phieu_chuyen_kho`, `sp_nhan_phieu_chuyen_kho`, `sp_huy_phieu_chuyen_kho`) và refresh Materialized Views.
- `database/seed/development/seed_auth.py` — Seed 5 tài khoản demo theo vai trò, 2 tài khoản kiểm thử (`unverified@example.com`, `locked@example.com`), token xác thực mẫu và 12 thiết bị Kiosk (`KIOSK-CN01-01` .. `KIOSK-CN12-01`).
- `database/seed/development/seed_dev.py` — Script điều phối transaction (`BEGIN ... COMMIT`, rollback khi lỗi) và chạy kiểm tra toàn vẹn `--verify`.
- `database/seed/development/verify_seed.sql` — Bộ kiểm tra toàn vẹn dữ liệu SQL (`DO $$ ... END $$;`).

## 3. Số lượng bản ghi thực tế sau khi seed (`fitnesslife_dev`)

| Bảng / Materialized View | Số lượng bản ghi | Yêu cầu tối thiểu |
|---|---:|---:|
| `CHI_NHANH` | 12 | >= 12 |
| `HANG_HOI_VIEN` | 3 | >= 3 |
| `HOI_VIEN` | 207 | >= 200 |
| `NHAN_VIEN` | 64 | >= 60 |
| `LICH_SU_CONG_TAC` | 70 | Có dữ liệu chuyển chi nhánh & hoa hồng |
| `GOI_DICH_VU` | 16 | >= 16 |
| `DICH_VU_CHI_NHANH` | 192 | 12 chi nhánh x 16 gói |
| `SAN_PHAM` | 32 | >= 30 |
| `TON_KHO` | 360 | Tồn kho theo chi nhánh |
| `HOA_DON` | 504 | >= 500 |
| `CHI_TIET_DICH_VU` | 263 | — |
| `CHI_TIET_SAN_PHAM` | 242 | — |
| `DANG_KY_GOI` | 263 | >= 250 |
| `LICH_LAM_VIEC_PT` | 307 | >= 300 |
| `LICH_HEN_PT` | 203 | >= 200 |
| `CHECK_IN` | 5,006 | >= 5,000 |
| `CHECK_IN_ACTIVE` | 5 | Đồng bộ với `CHECK_IN` (`ThoiGianRa IS NULL`) |
| `CHECK_IN_GLOBAL_ID` | 5,006 | Đồng bộ với `CHECK_IN` |
| `PHIEU_CHUYEN_KHO` | 30 | >= 30 |
| `CHI_TIET_PHIEU_CHUYEN_KHO` | 30 | — |
| `TAI_KHOAN` | 18 | 5 vai trò + unverified + locked + bản ghi tối thiểu trước đó |
| `TOKEN_XAC_THUC` | 14 | — |
| `THIET_BI_KIOSK` | 12 | >= 12 |
| `mv_thong_ke_checkin_thang` | 81 | Đã refresh |
| `mv_doanh_thu_thang_chinhanh` | 73 | Đã refresh |

## 4. Lệnh chạy seed và kiểm tra dữ liệu

```powershell
# Chạy seed kèm kiểm tra toàn vẹn (lấy DEV_SEED_PASSWORD từ .env.dev-accounts.json hoặc biến môi trường)
python database/seed/development/seed_dev.py --verify

# Chạy kiểm tra SQL độc lập
Get-Content database/seed/development/verify_seed.sql -Raw | docker exec -i fitnesslife-postgres-audit psql -U fitnesslife -d fitnesslife_dev
```

## 5. Các tình huống nghiệp vụ đã phủ trong dữ liệu

- **Authentication:** 5 vai trò hoạt động (`member`, `front_desk`, `personal_trainer`, `branch_manager`, `headquarters`), tài khoản chưa xác thực (`Chờ xác thực`), tài khoản bị khóa (`Tạm khóa`).
- **Kiosk Check-in/Check-out:** `HV0001` có gói còn hiệu lực tại `CN01` (giờ mở cửa `00:00:00 - 23:59:00` để test 24/7); `HV0002` chỉ có gói `Hết hạn`; `HV0011..HV0015` đang có phiên check-in mở trong `CHECK_IN_ACTIVE`.
- **Member Portal & Online Store:** Gói tập Gym/Yoga/PT/Spa, sản phẩm thể thao với phương thức thanh toán hợp lệ (`Tiền mặt`, `VNPay`, `Thẻ`), biên tồn kho `SoLuongTon = 0` (`SP_BOTTLE_01` tại `CN01`) và sắp hết hàng `SoLuongTon = 4 <= NguongCanhBao = 10` (`SP_29` tại `CN01`).
- **Dịch vụ tạm ngưng (DEC-10):** `GOI_SPA_10` tại `CN02` và `GOI_14` tại `CN12` ở trạng thái `Tạm ngừng`.
- **PT Booking & Reviews:** `HV0001` có gói PT còn buổi (`DK_DEV_0002`) và buổi tập `LH_DEV_0001` đã hoàn thành chưa đánh giá cùng `NV0002` (lịch làm việc cả tuần 07:00–21:00 tại `CN01`).
- **Chuyển kho & Doanh thu:** 30 phiếu chuyển kho qua đủ trạng thái (đã nhận, đã xuất, đã hủy, chờ xuất), 500+ hóa đơn (đã thanh toán, chưa thanh toán, đã hủy qua `sp_huy_hoa_don`), 70 dòng lịch sử công tác phục vụ tính hoa hồng/lương động.

