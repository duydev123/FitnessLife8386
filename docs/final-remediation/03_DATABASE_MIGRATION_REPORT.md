# 03 — DATABASE MIGRATION REPORT

- **Backup trước migration**: `C:\FitnessLife\backups\fitnesslife_dev_pre_step12_2026-12-11.dump` (`512,759 bytes`, định dạng `pg_dump -Fc`, đã kiểm chứng restore thành công sang DB tạm `fitnesslife_restore_tmp` với `207` `HOI_VIEN` và `533` `HOA_DON`).
- **Migration áp dụng lên `fitnesslife_dev`**: `database/step12_hq_procedures.sql` (tạo 4 stored procedures `SECURITY DEFINER`: `sp_hq_xoa_chi_nhanh`, `sp_hq_xoa_goi_dich_vu`, `sp_hq_xoa_san_pham`, `sp_hq_lam_moi_bao_cao_mv` và phân quyền `EXECUTE` riêng cho `fitnesslife_hq`).
- **Fresh Installation & Idempotency (`fitnesslife_final_audit`)**: Toàn bộ 15/15 bước `database/install.sql` chạy sạch từ đầu; chạy lại `step10`, `step11`, `step12` đạt idempotent 100%.

