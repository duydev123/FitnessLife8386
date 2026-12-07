# Thay đổi Schema Thực tế Phase 2.4 (`DATABASE_SCHEMA_DELTA.md`)

Tài liệu này ghi nhận **toàn bộ thay đổi schema thực tế** đã triển khai trong `database/step8_auth_schema.sql` và `database/step9_ui_database_alignment.sql` (toàn bộ là **additive migration**, không phá vỡ bảng/dữ liệu cũ).

## 1. Bảng & Chỉ mục mới (`step8_auth_schema.sql`)
- `public.TAI_KHOAN` (+ `uq_taikhoan_email_lower`, `idx_taikhoan_vaitro_trangthai`)
- `public.OAUTH_LIEN_KET` (+ `idx_oauth_taikhoan`)
- `public.TOKEN_XAC_THUC` (+ `idx_token_taikhoan_loai`)
- `public.PHIEN_DANG_NHAP` (+ `idx_phien_taikhoan_active`)
- `public.THIET_BI_KIOSK` (+ `idx_kiosk_chinhanh_trangthai`)

## 2. Bảng, Cột, View & Chỉ mục mới (`step9_ui_database_alignment.sql` & `step10_final_business_rules.sql`)
- `public.DICH_VU_CHI_NHANH` (`PK_DICH_VU_CHI_NHANH (MaChiNhanh, MaGoi)`, `CK_DVCN_TrangThai`, `idx_dvcn_goi_trangthai`)
- `public.TON_KHO.NguongCanhBao` (`INTEGER NOT NULL DEFAULT 10`, `CK_TonKho_NguongCanhBao CHECK (NguongCanhBao >= 0)`)
- `public.v_ton_kho_chi_nhanh` (View dẫn xuất `'Hết hàng'`, `'Sắp hết hàng'`, `'Bình thường'`)

## 3. Trigger & Stored Procedure mới / cập nhật
- `fn_auth_normalize_taikhoan()` / `trg_auth_normalize_taikhoan`
- `sp_auth_dang_ky_hoi_vien`, `sp_auth_xac_thuc_token`, `sp_auth_lien_ket_hoi_vien`, `sp_auth_xoay_refresh_token`, `sp_auth_thu_hoi_phien`
- `sp_cap_nhat_trang_thai_dich_vu_chi_nhanh`
- `sp_hq_tao_chi_nhanh`, `sp_hq_cap_nhat_chi_nhanh`, `sp_hq_tao_goi_dich_vu`, `sp_hq_cap_nhat_goi_dich_vu`, `sp_hq_tao_san_pham`, `sp_hq_cap_nhat_san_pham`, `sp_hq_cap_nhat_hang_hoi_vien`, `sp_hq_tao_nhan_vien`, `sp_hq_cap_nhat_nhan_vien`, `sp_hq_dieu_chuyen_nhan_vien`
- `sp_cap_nhat_nguong_canh_bao_ton_kho` (`DEC-09`)
- `fn_ctdv_kiem_tra_dich_vu_chi_nhanh()` / `trg_ctdv_kiem_tra_dich_vu_cn` (`DEC-10`)
- Cập nhật `sp_thanh_toan_hoa_don`, `sp_dat_lich_hen_pt`, `fn_kiem_tra_goi_pt_lich_hen()` thực thi `DEC-10` (`SECURITY DEFINER SET search_path = public, pg_temp`)

## 4. Role DB mới
- `fitnesslife_auth` (`NOLOGIN`)
- `fitnesslife_hq` (`NOLOGIN`)

## 5. Chiến lược Rollback An toàn
Vì toàn bộ là bảng và thủ tục mới độc lập, có thể rollback sạch mà không ảnh hưởng dữ liệu kinh doanh cốt lõi bằng cách chạy theo thứ tự ngược lại:
1. `DROP PROCEDURE` cho `sp_hq_*`, `sp_cap_nhat_trang_thai_dich_vu_chi_nhanh`, `sp_auth_*` và `DROP FUNCTION fn_auth_normalize_taikhoan() CASCADE`.
2. `DROP TABLE IF EXISTS DICH_VU_CHI_NHANH, THIET_BI_KIOSK, PHIEN_DANG_NHAP, TOKEN_XAC_THUC, OAUTH_LIEN_KET, TAI_KHOAN`.
3. `REVOKE ALL` / `DROP ROLE IF EXISTS fitnesslife_hq, fitnesslife_auth`.

