# Database Business Decisions Matrix

**Branch:** `fix/database-integration`  
**Phase 2.3 Status:** `DEC-01` through `DEC-06` **APPROVED & IMPLEMENTED**; `DEC-07` **RESERVED FOR PHASE 2.4**; `DEC-08` **DEFERRED**.

| # | Topic | Decision | Status | Artifact |
|---|---|---|---|---|
| **DEC-01** | Official Check-in / Check-out | PostgreSQL stored procedures (`sp_checkin`, `sp_checkout`) | **APPROVED & IMPLEMENTED** | `database/step7_branch_checkin.sql` |
| **DEC-02** | One-Open-Session Policy | DB-level `CHECK_IN_ACTIVE` registry (`MaHoiVien PK`) with atomic sync triggers | **APPROVED & IMPLEMENTED** | `database/step7_branch_checkin.sql` |
| **DEC-03** | Branch Capacity | `CHI_NHANH.SucChua INTEGER NOT NULL DEFAULT 200 CHECK (SucChua > 0)` (200 = backfill default) | **APPROVED & IMPLEMENTED** | `database/step7_branch_checkin.sql` |
| **DEC-04** | Branch Membership Eligibility | All-access across active branches (Gym/Yoga/PT 1-1; Spa-only excluded from gym floor) | **APPROVED & IMPLEMENTED** | `database/step7_branch_checkin.sql` |
| **DEC-05** | Invoice Payment, Stock Deduction & Cancellation | Atomic `sp_thanh_toan_hoa_don` & `sp_huy_hoa_don` (`p_HoanTraKho` flag, consumed-PT guard) | **APPROVED & IMPLEMENTED** | `database/step7_inventory_procedures.sql` |
| **DEC-06** | Stock Transfer Procedures | Atomic `sp_tao/xuat/nhan/huy_phieu_chuyen_kho` (`Chờ duyệt -> Đang chuyển -> Hoàn thành/Hủy`) | **APPROVED & IMPLEMENTED** | `database/step7_inventory_procedures.sql` |
| **DEC-07** | Authentication Schema | Dedicated tables (`TAI_KHOAN`, `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, `PHIEN_DANG_NHAP`, `THIET_BI_KIOSK`) | **USER CONFIRMED & IMPLEMENTED (Phase 2.4)** | `database/step8_auth_schema.sql` |
| **DEC-08** | UI-Driven DB Fields | Superseded by Phase 2.4.2–2.4.3 (`UIDEC-01`–`UIDEC-08`, `DEC-09`, `DEC-10`) | **COMPLETED IN PHASE 2.4** | `database/step9_ui_database_alignment.sql`, `database/step10_final_business_rules.sql` |
| **DEC-09** | Inventory Warning Threshold | `TON_KHO.NguongCanhBao INTEGER NOT NULL DEFAULT 10 CHECK (>= 0)` + `v_ton_kho_chi_nhanh` + `sp_cap_nhat_nguong_canh_bao_ton_kho` | **USER CONFIRMED & IMPLEMENTED (Phase 2.4.3)** | `database/step10_final_business_rules.sql` |
| **DEC-10** | Branch Service Suspension | Suspend new purchases (`CHI_TIET_DICH_VU`, `sp_thanh_toan_hoa_don`) & PT bookings (`sp_dat_lich_hen_pt`, `trg_lhpt_kiem_tra_goi_pt`) at affected branch while preserving paid entitlements | **USER CONFIRMED & IMPLEMENTED (Phase 2.4.3)** | `database/step10_final_business_rules.sql` |
