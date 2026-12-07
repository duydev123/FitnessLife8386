# Dự thảo Pull Request (`PROPOSED_PULL_REQUEST.md`)

## Tiêu đề PR Đề xuất
`feat(db): complete database remediation, auth/UI alignment, F-03 rules, and S0-S3 benchmark`

## Mô tả PR
### 1. Tóm tắt thay đổi
- Khắc phục triệt để các lỗi lõi Phase 2.2–2.3.2 (`DB-01..07`, `REV-01..03`, `SEC-01`, `PART-01`) và triển khai `DEC-01`–`DEC-10`, `UIDEC-01`–`UIDEC-08`, `F-01`–`F-07` (bao gồm `F-03` dời lịch PT).
- Triển khai Schema Xác thực (`step8_auth_schema.sql`), đồng bộ UI–DB + role `fitnesslife_hq` (`step9_ui_database_alignment.sql`), và quy tắc tồn kho/dịch vụ/dời lịch PT (`step10_final_business_rules.sql`).
- Hoàn tất đồng bộ 20 màn hình Stitch (`design/stitch/**` + đặc tả) và bộ benchmark `S0`–`S3` cuối cùng (`results/final/` + `10` biểu đồ `charts/final/`).

### 2. Hướng dẫn Migration
- Xem chi tiết tại `docs/audit/DATABASE_INSTALLATION_ORDER.md` (chạy với `ON_ERROR_STOP=1` cho cả cài mới và nâng cấp từ DB đã có dữ liệu).

### 3. Bằng chứng Kiểm thử
- Auth (`Suite A`): **19/19 PASS** | Alignment (`Suite B`): **15/15 PASS** | Hóa đơn (`test_step3_hoadon_hang.sql`): **12/12 PASS** | `DEC-09` & `DEC-10` (`Suite C`): **23/23 PASS** | `F-03`: **22/22 PASS** | Benchmark `S0`–`S3` + Multi-branch: **0.0% lỗi kỹ thuật**.

### 4. Breaking Changes & Giới hạn Benchmark
- `LICH_HEN_PT` ở trạng thái `'Đã đặt'` bắt buộc có `MaDangKy` hợp lệ và bị chặn đặt/dời lịch sang chi nhánh `'Tạm ngừng'`.
- `HOA_DON.HinhThucThanhToan` giữ nguyên `('Tiền mặt', 'VNPay', 'Thẻ')`.
- Mục tiêu `P95 < 50 ms` đạt tại 1–5 clients trên 1 chi nhánh (`CN01`) và đạt tại 50 clients (`46.87–49.49 ms`) khi phân tán đều qua 12 chi nhánh.

### 5. Reviewers Đề xuất
- **Duỹ** (`duydev123` — DDL, Auth, ERD)
- **Huy** (`huycentrix` — Hóa đơn, Kho, Seed)
- **Khánh** (`1yua3` — PT, Điều chuyển, `F-03`)
- **Hoàng** (`ddhoang2440` — Tác giả PR: tự kiểm tra Tối ưu, Security, Benchmark; không yêu cầu self-review trên GitHub)

