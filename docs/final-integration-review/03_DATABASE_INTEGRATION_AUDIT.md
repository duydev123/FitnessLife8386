# 03 — DATABASE INTEGRATION AUDIT

- **Docker Container**: `fitnesslife-postgres-audit` (PostgreSQL 16.16, port `5434`, `TimeZone = Etc/UTC`)
- **Fresh Audit DB**: `fitnesslife_final_audit` (tạo mới hoàn toàn)
- **Primary Dev DB**: `fitnesslife_dev` (chỉ đọc kiểm tra)

## 1. Fresh Installation (`database/install.sql` — 15/15 bước)
Chạy `psql -v ON_ERROR_STOP=1 -U fitnesslife -d fitnesslife_final_audit -f /tmp/fl_audit_db/install.sql` thành công với exit code `0`:
- `[1/15]` `table.sql` → `[15/15]` `step12_hq_procedures.sql`
- Kết quả catalog trên `fitnesslife_final_audit`: `54` tables/partitions, `1` view (`v_ton_kho_chi_nhanh`), `2` materialized views (`mv_thong_ke_checkin_thang`, `mv_doanh_thu_thang_chinhanh`), `150` indexes, `220` triggers, `249` routines.

## 2. Idempotency Verification
- Chạy lại liên tiếp `step10_final_business_rules.sql`, `step11_membership_ranking_policy.sql`, `step12_hq_procedures.sql` trên `fitnesslife_final_audit`: **PASS** (exit code `0`, không lỗi trùng object).

## 3. Lệch schema trên `fitnesslife_dev` & Thiếu login role HQ (Finding `F-INT-07`)
- Kiểm tra `pg_proc` trên `fitnesslife_dev` cho thấy **0/4** thủ tục của `step12_hq_procedures.sql` (`sp_hq_lam_moi_bao_cao_mv`, `sp_hq_xoa_chi_nhanh`, `sp_hq_xoa_goi_dich_vu`, `sp_hq_xoa_san_pham`) chưa được cài đặt trên `fitnesslife_dev`.
- Kiểm tra `pg_roles` trên `fitnesslife-postgres-audit` cho thấy:
  - Các role đang có: `fitnesslife` (superuser), `app_runtime_user` (`fitnesslife_app`), `auth_runtime_user` (`fitnesslife_auth`), và các NOLOGIN roles `fitnesslife_app`, `fitnesslife_auth`, `fitnesslife_hq`, `fitnesslife_migrator`.
  - **Chưa có** login role cho `fitnesslife_hq` (ví dụ `hq_runtime_user`) và `server/.env` chưa cấu hình `HQ_DATABASE_URL` / `HQ_PGUSER`.
- Kiểm tra `has_function_privilege` trên `fitnesslife_final_audit`:
  - `sp_hq_*`: `fitnesslife_app = f`, `fitnesslife_auth = f`, `fitnesslife_hq = t`.
  - `sp_auth_dang_ky_hoi_vien`: `fitnesslife_app = f`, `fitnesslife_auth = t`, `fitnesslife_hq = f`.
  - `sp_checkin`, `sp_checkout`, `sp_thanh_toan_hoa_don`, `sp_huy_hoa_don`, `sp_*_phieu_chuyen_kho`: `fitnesslife_app = t`, `fitnesslife_auth = f`, `fitnesslife_hq = f`.

