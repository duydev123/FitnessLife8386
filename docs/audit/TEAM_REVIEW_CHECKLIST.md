# Danh sách Kiểm tra Phê duyệt Đội ngũ (`TEAM_REVIEW_CHECKLIST.md`)

- [ ] **Duỹ (Database Foundation, Auth & Rules):** Phê duyệt `step8_auth_schema.sql`, `step9_ui_database_alignment.sql`, `step10_final_business_rules.sql` (`TON_KHO.NguongCanhBao`, `v_ton_kho_chi_nhanh`, `DICH_VU_CHI_NHANH`), và cập nhật ERD chính thức.
- [ ] **Huy (Invoices, Loyalty & Inventory):** Xác nhận bảo toàn `HOA_DON.HinhThucThanhToan` (`UIDEC-01`), `PHIEU_CHUYEN_KHO` (`UIDEC-02`), `100.000 VNĐ = 1 điểm` (`UIDEC-04`), và kiểm tra `DEC-09` (`NguongCanhBao DEFAULT 10`) + `DEC-10` (`sp_thanh_toan_hoa_don`).
- [ ] **Khánh (PT, HR & Commission):** Phê duyệt `sp_hq_dieu_chuyen_nhan_vien`, `sp_dat_lich_hen_pt` + `fn_kiem_tra_goi_pt_lich_hen()` (`DEC-10`), bảo toàn hoa hồng (`UIDEC-07`), ánh xạ `ThuTrongTuan` (`2..8`), và chốt ngữ nghĩa dời lịch PT khi tạm ngừng.
- [ ] **Hoàng (Optimization & Integration):** Phê duyệt `DATABASE_INSTALLATION_ORDER.md` (tới `step10`), kiến trúc 3 DB pool (`fitnesslife_auth`, `fitnesslife_app`, `fitnesslife_hq`), và chuẩn bị benchmark S0–S3 ở Phase 2.5.
