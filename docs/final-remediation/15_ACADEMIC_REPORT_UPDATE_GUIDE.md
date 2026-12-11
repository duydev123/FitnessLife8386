# 15 — ACADEMIC REPORT UPDATE GUIDE (GOOGLE DOCS)

Các nội dung cần đồng bộ trong báo cáo học thuật (chỉ dựa trên source code và kết quả thực nghiệm đã xác minh):

1. **Business Rules & Membership Ranking Policy (`step11_membership_ranking_policy.sql`)**:
   - Hội viên mới mặc định **`UNRANKED`** (`HOI_VIEN.MaHang = NULL`, chiết khấu `0%`), không fallback `'SILVER'`.
   - Ngưỡng chi tiêu năm và chiết khấu chính thức: `SILVER` (`>= 5.000.000 VNĐ`, `5%`), `GOLD` (`>= 15.000.000 VNĐ`, `10%`), `PLATINUM` (`>= 30.000.000 VNĐ`, `15%`). `100.000 VNĐ` thực trả = `1` điểm tích lũy. Hạng mới áp dụng cho giao dịch tiếp theo. Hủy hóa đơn qua `sp_huy_hoa_don` thu hồi chi tiêu, điểm, xét lại hạng, hủy `DANG_KY_GOI` và hoàn tồn kho.
2. **ERD, RDM & Physical Schema**:
   - Cập nhật `HOI_VIEN.MaHang` thành `NULL DEFAULT NULL` (`REFERENCES HANG_HOI_VIEN`).
   - Bổ sung 5 bảng xác thực (`step8_auth_schema.sql`: `TAI_KHOAN`, `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, `PHIEN_DANG_NHAP`, `THIET_BI_KIOSK`), `DICH_VU_CHI_NHANH` (`step9`), `TON_KHO.NguongCanhBao` (`step10`), `CHECK_IN_ACTIVE` và `CHECK_IN_GLOBAL_ID` (`step5`/`step7`), `CHECKOUT_IDEMPOTENCY` (`step13_checkout_idempotency.sql`), và `QR_PASS_TOKEN` (`step14_qr_pass_security.sql` — QR động HMAC-SHA256 dùng một lần, TTL 5 phút, chống replay atomic).
   - **Thống kê đối tượng DB cuối cùng (`fitnesslife_dev`)**: `27` bảng nghiệp vụ, `116` partition theo tháng của `CHECK_IN` (không tính partition thành thực thể nghiệp vụ riêng trong ERD/RDM), `1` regular view, `2` materialized views, `155` indexes, `81` triggers, `217` functions, `32` procedures.
   - **Loại gói dịch vụ chuẩn (`CANONICAL_SERVICE_CATEGORIES`)**: `Gym`, `Yoga`, `PT 1-1`, `Spa`.
   - **Cài đặt chuẩn**: `database/install.sql` gồm `17` bước (`[1/17]`–`[17/17]`).
3. **Database Roles & Least Privilege**:
   - 3 login runtime roles tách biệt: `app_runtime_user` (`fitnesslife_app`), `auth_runtime_user` (`fitnesslife_auth`), `hq_runtime_user` (`fitnesslife_hq`). `hqPool` fail-closed nếu thiếu `HQ_DATABASE_URL`.
4. **Stored Procedures & Triggers**:
   - Liệt kê đầy đủ `sp_hq_*` từ `step9` và `step12_hq_procedures.sql` (`sp_hq_xoa_chi_nhanh`, `sp_hq_xoa_goi_dich_vu`, `sp_hq_xoa_san_pham`, `sp_hq_lam_moi_bao_cao_mv`), cùng `sp_huy_hoa_don` và `sp_tao/xuat/nhan/huy_phieu_chuyen_kho`.
5. **Indexes, Partitioning, Materialized Views & Benchmark (`S0`–`S3`)**:
   - Giữ nguyên số liệu `Q01`–`Q08` (`benchmark_summary.csv`), phân vùng tháng `CHECK_IN`, và `mv_thong_ke_checkin_thang`, `mv_doanh_thu_thang_chinhanh`.
6. **Web Functional Requirements & Phạm vi giới hạn**:
   - Tổng hợp 5 vai trò + Kiosk, quy trình Member Store → Persistent Idempotent Checkout → Mock Payment Gateway (`TEST MODE`) → Invoices → Memberships (6/trang) → PT Booking/Reschedule/Cancel, và các tính năng HQ (Overview, Catalog, HR Transfers, Payroll).
   - Ghi rõ các hạng mục phụ thuộc cấu hình/phần cứng ngoài vẫn giữ trạng thái **`BLOCKED`**: Google OAuth (`GOOGLE_CLIENT_ID`), Email SMTP (`SMTP_HOST`), và thiết bị quét QR phần cứng.

