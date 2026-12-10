# DATABASE CLEANUP REPORT — `fitnesslife-postgres-audit` (Port `5434`)

## 1. Tóm tắt thực hiện
- **Container PostgreSQL**: `fitnesslife-postgres-audit` (PostgreSQL 16.16, `127.0.0.1:5434`)
- **Backup trước khi dọn dẹp**:
  - File backup ngoài Git repository: `C:\FitnessLife\backups\fitnesslife_dev_2026-12-10.dump` (`511,507 bytes`, định dạng `pg_dump -Fc`).
  - Đã kiểm chứng restore thành công sang DB tạm `fitnesslife_restore_verify` (`207` `HOI_VIEN`, `533` `HOA_DON`, `3` `HANG_HOI_VIEN`), sau đó đã xóa DB tạm.
- **Bảo toàn artifacts & scripts**:
  - Toàn bộ benchmark artifacts trong `database/step6_benchmark/` (`83` `.json`, `10` `.csv`, `16` `.png`, `63` `.txt`, `11` `.sql`, `7` `.py`, `1` `.md`) và `10` báo cáo benchmark trong `docs/audit/` được giữ nguyên vẹn.
  - Docker container, Docker volume, PostgreSQL roles (`fitnesslife`, `fitnesslife_app`, `fitnesslife_auth`, `fitnesslife_hq`, `app_runtime_user`, `auth_runtime_user`) và toàn bộ migration scripts (`database/install.sql`, `step3`–`step11`) được giữ nguyên vẹn.

## 2. Kết quả dọn dẹp
- **Số database đã xóa theo phê duyệt**: **37 databases** (`0` kết nối đang hoạt động trước khi xóa).
- **Dung lượng giải phóng**: **`2,643 MB`** (`2,770,862,139 bytes`, ~`2.58 GiB`).
- **4 databases còn lại (bắt buộc giữ)**:
  - `fitnesslife_dev` (`15 MB`) — Database chính của ứng dụng (`server/.env`)
  - `postgres` (`7,599 kB`) — Database hệ thống
  - `template0` (`7,433 kB`) — Template chuẩn PostgreSQL
  - `template1` (`7,513 kB`) — Template mặc định PostgreSQL

## 3. Danh sách 37 database đã xóa
- Nhóm benchmark: `fitnesslife_bench_s0` (175 MB), `fitnesslife_bench_s1` (227 MB), `fitnesslife_bench_s2` (242 MB), `fitnesslife_bench_s3` (243 MB), `fitnesslife_p23_bench` (227 MB).
- Nhóm audit/upgrade/timezone/regression cũ: `fitnesslife_p245_upgrade` (194 MB), `fitnesslife_p222_utc` (190 MB), `fitnesslife_p24_upgrade` (189 MB), `fitnesslife_p246_vn` (185 MB), `fitnesslife_fix_utc` (137 MB), `fitnesslife_audit` (136 MB), `fitnesslife_p222_vn` (133 MB), `fitnesslife_fix_vn` (131 MB).
- Nhóm unit/integration/install test tạm: `fitnesslife_p246_rb`, `fitnesslife_p246_rc`, `fitnesslife_p245_reg_b`, `fitnesslife_p245_reg_c`, `fitnesslife_p246_test`, `fitnesslife_p246_ra`, `fitnesslife_p245_reg_a`, `fitnesslife_install_test`, `fitnesslife_p246_reg`, `fitnesslife_p245_reg`, `fitnesslife_p245_fresh`, `fitnesslife_schema_final_test`, `fitnesslife_p24_auth_test`, `fitnesslife_p243_fresh`, `fitnesslife_p24_b_test`, `fitnesslife_p24_huy`, `fitnesslife_p232_sec`, `fitnesslife_p231_adv`, `fitnesslife_p23_unit`, `fitnesslife_audit_unit`, `fitnesslife_p222_unit`, `fitnesslife_repro_unit`, `fitnesslife_review_tmp`, `fitnesslife_table_only`.

## 4. Kiểm tra sau dọn dẹp (Post-cleanup Verification)
- **Data integrity `fitnesslife_dev`**: `HANG_HOI_VIEN = 3`, `HOI_VIEN = 207`, `HOA_DON = 533`, `DANG_KY_GOI = 289`, `LICH_HEN_PT = 208`, `CHECK_IN = 5008`; `bad_hd_amounts = 0`, `neg_pt_sessions = 0`, `orphan_ctdv = 0`, `orphan_ctsp = 0`.
- **Health & Readiness (`http://localhost:4000`)**:
  - `GET /api/v1/health`: `200 OK` (`database.connected: true`)
  - `GET /api/v1/ready`: `200 OK` (`database.connected: true`)
- **Frontend (`http://localhost:5173`)**: `200 OK`.

