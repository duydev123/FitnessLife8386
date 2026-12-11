# 04 — DATABASE SECURITY REPORT

- **Roles & Least Privilege**:
  - Tạo login role `hq_runtime_user` (`NOSUPERUSER NOCREATEDB NOCREATEROLE`, `GRANT fitnesslife_hq TO hq_runtime_user`), cấu hình `HQ_DATABASE_URL` trong `server/.env`.
  - Kiểm chứng `CALL public.sp_hq_lam_moi_bao_cao_mv()` chạy thành công dưới quyền `hq_runtime_user`.
  - Cập nhật `server/src/config/database.ts`: `hqPool` **fail-closed** (`unconfiguredHqPool`) khi thiếu `HQ_DATABASE_URL` / `HQ_PG*`, tuyệt đối không fallback âm thầm về `app_runtime_user`.
- **Stored Procedure Isolation**:
  - `sp_hq_*`: chỉ `fitnesslife_hq` có quyền `EXECUTE`.
  - `sp_auth_*`: chỉ `fitnesslife_auth` có quyền `EXECUTE`.
  - `sp_checkin`, `sp_checkout`, `sp_thanh_toan_hoa_don`, `sp_huy_hoa_don`, `sp_*_phieu_chuyen_kho`: chỉ `fitnesslife_app` có quyền `EXECUTE`.

