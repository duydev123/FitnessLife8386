# Đánh giá Bảo mật & Cách ly Role Cuối cùng (`FINAL_DATABASE_SECURITY_REVIEW.md`)

## 1. Xác minh Sau Khắc phục (`F-02`, `F-04`, `F-05`)
- **Rò rỉ `PUBLIC` trên hàm/thủ tục (`fn_*`, `sp_*`):** **0** ở cả `fitnesslife_p245_fresh` và `fitnesslife_p245_upgrade` (`proacl` của `fn_kiem_tra_goi_pt_lich_hen()` và `fn_truncate_checkin_global_id()` đều là `{fitnesslife=X/fitnesslife}`).
- **`SECURITY DEFINER`:** **30/30** hàm/thủ tục đều đặt `search_path = public, pg_temp`, schema-qualified `public.*`, chủ sở hữu `fitnesslife`.
- **Ranh giới `F-04` (`HOA_DON.TrangThai`):** `fitnesslife_app` chỉ có quyền `SELECT` trên cột `TrangThai` (`permission denied for table hoa_don` khi thử `INSERT` `'Đã thanh toán'`); `fitnesslife_migrator` giữ quyền nhập dữ liệu lịch sử có kiểm soát bởi `trg_hd_yeu_cau_sp_kho`.

## 2. Cách ly 3 Runtime Roles (`fitnesslife_app`, `fitnesslife_auth`, `fitnesslife_hq`)
- `fitnesslife_app` bị chặn (`42501`) ở `TAI_KHOAN`, `TOKEN_XAC_THUC`, `sp_auth_*`, `sp_hq_*`.
- `fitnesslife_auth` bị chặn (`42501`) ở `TON_KHO`, `sp_hq_*`, `sp_cap_nhat_nguong_canh_bao_ton_kho`, `sp_cap_nhat_trang_thai_dich_vu_chi_nhanh`.
- `fitnesslife_hq` bị chặn (`42501`) ở `TAI_KHOAN`, `TOKEN_XAC_THUC`, và DML trực tiếp lên `CHI_NHANH`.
- **Lưu ý phân tầng:** Giới hạn dữ liệu theo từng `MaChiNhanh` của `front_desk` / `branch_manager` / `kiosk` thực thi tại Express RBAC (`requireBranchScope`).
