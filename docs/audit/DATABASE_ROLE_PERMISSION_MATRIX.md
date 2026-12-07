# Ma trận Vai trò & Quyền Cơ sở dữ liệu (Cập nhật Phase 2.4)

| Đối tượng / Quyền | `PUBLIC` | `fitnesslife_app` (Nghiệp vụ) | `fitnesslife_auth` (Xác thực) | `fitnesslife_hq` (Headquarters) | `fitnesslife_migrator` / Owner |
|---|---|---|---|---|---|
| `SCHEMA public` (`CREATE`) | **REVOKED** | `USAGE` | `USAGE` | `USAGE` | `USAGE`, `CREATE` |
| Bảng Auth (`TAI_KHOAN`, `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, `PHIEN_DANG_NHAP`, `THIET_BI_KIOSK`) | **REVOKED** | **DENIED** | `SELECT, INSERT, UPDATE, DELETE` | **DENIED** | Full |
| Thủ tục Auth (`sp_auth_*`) | **REVOKED** | **DENIED** | **`EXECUTE`** | **DENIED** | `EXECUTE` |
| Bảng tra cứu cho Auth (`HOI_VIEN`, `NHAN_VIEN`, `CHI_NHANH`) | **REVOKED** | Theo `SEC-01` | `SELECT` cột tối thiểu | `SELECT` | Full |
| Bảng danh mục & nhân sự (`CHI_NHANH`, `GOI_DICH_VU`, `SAN_PHAM`, `HANG_HOI_VIEN`, `NHAN_VIEN`, `LICH_SU_CONG_TAC`) | **REVOKED** | `SELECT` | Chỉ cột lookup tối thiểu (không `LICH_SU_CONG_TAC`) | **`SELECT` ONLY** (ghi qua `sp_hq_*`) | Full |
| Thủ tục HQ (`sp_hq_*`) & `fn_tinh_hoa_hong_pt_thang` | **REVOKED** | **DENIED** (`sp_hq_*`) | **DENIED** | **`EXECUTE`** | `EXECUTE` |
| `DICH_VU_CHI_NHANH` & `sp_cap_nhat_trang_thai_dich_vu_chi_nhanh` | **REVOKED** | `SELECT` + **`EXECUTE` SP** | **DENIED** | `SELECT` | Full |
| Nghiệp vụ lõi (`sp_checkin`, `sp_checkout`, `sp_thanh_toan_hoa_don`, `sp_huy_hoa_don`, `sp_*_phieu_chuyen_kho`, `sp_dat_lich_hen_pt`) | **REVOKED** | **`EXECUTE`** | **DENIED** | **DENIED** | `EXECUTE` |
| Báo cáo MV (`mv_thong_ke_checkin_thang`, `mv_doanh_thu_thang_chinhanh`) | **REVOKED** | `SELECT` | **DENIED** | `SELECT` | Full |
