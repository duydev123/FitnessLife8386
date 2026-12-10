# Thứ tự Cài đặt Cơ sở dữ liệu Chuẩn (`DATABASE_INSTALLATION_ORDER.md`)

## 0. Khi nào sử dụng từng tệp cài đặt?
| Tệp | Mục đích & Khi nào sử dụng |
|---|---|
| `database/install.sql` | **Khuyên dùng khi cài đặt mới từ đầu:** Script tổng hợp chạy tuần tự 13 bước theo đúng thứ tự chuẩn (`\ir` + `ON_ERROR_STOP=on`), dễ bảo trì và kiểm toán từng bước. |

| `database/table.sql` | **DDL nền tảng (Step 1–2):** Chỉ dùng làm bước đầu tiên khi dựng thủ công hoặc đối chiếu thiết kế lõi `17` bảng gốc. |
| Các tệp `database/step*.sql` riêng lẻ | **Dùng khi nâng cấp DB đã có dữ liệu** (theo Mục 2) hoặc kiểm thử từng phân hệ độc lập. |

## 1. Cài đặt mới (PostgreSQL 16, `ON_ERROR_STOP=1`)
1. Chạy `database/install.sql` (`ON_ERROR_STOP=1`):
```bash
psql -v ON_ERROR_STOP=1 -U <admin_user> -d <target_db> -f database/install.sql
```
*(Để xuất DDL tĩnh phục vụ sinh ERD hoặc đối chiếu schema sau khi cài đặt, chạy `pg_dump --schema-only --no-owner --no-privileges -U <admin_user> -d <target_db> -f schema_dump.sql`.)*

Thứ tự chi tiết bên trong `database/install.sql`:
1. `database/table.sql` — 17 bảng lõi & ràng buộc.
2. `database/step3_hoadon_hang.sql` — Trigger tổng tiền, chi tiêu năm, hạng/điểm, bất biến hóa đơn và kích hoạt gói.
3. `database/step3_vd02_vd05.sql` — `SoBuoiPT`, `SoBuoiConLai`, `LICH_HEN_PT.MaDangKy`, chống overbooking `btree_gist`, lịch PT & hoa hồng.
4. `database/step4_seed_data.py` — Dữ liệu mẫu quy mô lớn (tùy chọn, tương thích `UTC` và `Asia/Ho_Chi_Minh`).
5. **Step 5 Optimization:**
   - `database/step5_optimization/02_create_indexes.sql`
   - `database/step5_optimization/03_partition_check_in.sql`
   - `database/step5_optimization/05_reporting_views.sql`
   - `database/step5_optimization/07_partition_maintenance.sql`
6. **Step 7 Business Procedures & Security:**
   - `database/step7_branch_checkin.sql` — `CHI_NHANH.SucChua`, `CHECK_IN_ACTIVE`, `sp_checkin`, `sp_checkout`. *(Phải chạy sau `03_partition_check_in.sql` nếu bật partition).*
   - `database/step7_inventory_procedures.sql` — `sp_thanh_toan_hoa_don`, `sp_huy_hoa_don`, `sp_*_phieu_chuyen_kho`.
   - `database/step7_security_hardening.sql` — Tạo `fitnesslife_migrator`, `fitnesslife_app`, thu hồi quyền `PUBLIC`.
7. **Step 8 Authentication Schema (Phase 2.4A):**
   - `database/step8_auth_schema.sql` — 5 bảng auth, `sp_auth_*`, tạo và cấp quyền tối thiểu cho `fitnesslife_auth`.
8. **Step 9 UI–Database Alignment (Phase 2.4B):**
   - `database/step9_ui_database_alignment.sql` — `DICH_VU_CHI_NHANH` + backfill an toàn, `sp_cap_nhat_trang_thai_dich_vu_chi_nhanh`, tạo `fitnesslife_hq` và 10 thủ tục `sp_hq_*` (thu hồi mọi quyền `PUBLIC`).
9. **Step 10 Final Business Rules (Phase 2.4.3):**
   - `database/step10_final_business_rules.sql` — `TON_KHO.NguongCanhBao`, view `v_ton_kho_chi_nhanh`, `sp_cap_nhat_nguong_canh_bao_ton_kho`, trigger & thủ tục thực thi `DEC-10` (`trg_ctdv_kiem_tra_dich_vu_cn`, `sp_thanh_toan_hoa_don`, `sp_dat_lich_hen_pt`, `fn_kiem_tra_goi_pt_lich_hen`), và khóa quyền cuối cùng.
10. **Step 11 Confirmed Membership Ranking Policy (Phase 3):**
   - `database/step11_membership_ranking_policy.sql` — Cho phép `HOI_VIEN.MaHang IS NULL` (`UNRANKED` mặc định cho hội viên chưa đủ ngưỡng chi tiêu), đồng bộ ngưỡng & chiết khấu `SILVER`/`GOLD`/`PLATINUM` và hàm `fn_xet_hang_hoivien` / `fn_tinh_giamgia_theo_hang`.
11. **Step 12 HQ Safe-Delete & MV Refresh Procedures (Phase 3):**
   - `database/step12_hq_procedures.sql` — 4 thủ tục `SECURITY DEFINER` (`sp_hq_xoa_chi_nhanh`, `sp_hq_xoa_goi_dich_vu`, `sp_hq_xoa_san_pham`, `sp_hq_lam_moi_bao_cao_mv`), giữ nguyên `SELECT`-only cho `fitnesslife_hq` trên các bảng gốc và Materialized Views.

## 2. Nâng cấp Database đã có dữ liệu (từ Phase 2.2 / 2.3.2 / 2.4)
> **Bắt buộc (`F-01`):** Mọi bản nâng cấp trên database đã có dữ liệu **phải chạy lại** `step3_hoadon_hang.sql` và `step3_vd02_vd05.sql` (cả 2 đều idempotent) trước khi chạy `step7`–`step10`, đảm bảo có đủ `LICH_HEN_PT.MaDangKy`, `trg_lhpt_kiem_tra_goi_pt`, `trg_hd_bao_ve_da_thanh_toan`, và `fn_dong_bo_tong_chi_tieu_nam()`. **Không** chạy lại `03_partition_check_in.sql` nếu `CHECK_IN` đã được partition trước đó.

1. Chạy `database/step3_hoadon_hang.sql` và `database/step3_vd02_vd05.sql` (`ON_ERROR_STOP=1`).
2. Nếu đã bật tối ưu Step 5 (trừ `03_partition_check_in.sql` nếu đã partition): chạy `02_create_indexes.sql`, `05_reporting_views.sql`, `07_partition_maintenance.sql`.
3. Chạy `database/step7_branch_checkin.sql`, `database/step7_inventory_procedures.sql`, `database/step7_security_hardening.sql`.
4. Chạy `database/step8_auth_schema.sql` (`ON_ERROR_STOP=1`).
5. Chạy `database/step9_ui_database_alignment.sql` (`ON_ERROR_STOP=1`).
6. Chạy `database/step10_final_business_rules.sql` (`ON_ERROR_STOP=1`).
7. Chạy `database/step11_membership_ranking_policy.sql` (`ON_ERROR_STOP=1`).
8. Chạy `database/step12_hq_procedures.sql` (`ON_ERROR_STOP=1`).
*(Các bước 4–8 đều additive & idempotent, bảo toàn 100% dữ liệu, ngưỡng cảnh báo và trạng thái dịch vụ đã cấu hình).*
