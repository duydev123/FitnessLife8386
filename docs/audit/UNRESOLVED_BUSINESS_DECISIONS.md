# Các Quyết định Nghiệp vụ Chưa chốt (`UNRESOLVED_BUSINESS_DECISIONS.md`)

> **Cập nhật Phase 2.4.3:** Mục `UI-09` (ngưỡng cảnh báo tồn kho) **ĐÃ ĐƯỢC CHỐT** theo `DEC-09` (`TON_KHO.NguongCanhBao`). Các mục còn lại dưới đây cần xác nhận trước khi triển khai Backend/Frontend ở Phase 2.5+:

1. **Dời lịch hẹn PT đã tồn tại khi chi nhánh đang `'Tạm ngừng'` (`F-03` / `DEC-10`):**
   - **Trạng thái:** **`RESOLVED` (User Approved Option A — Phase 2.4.6).** Đã triển khai trong `database/step10_final_business_rules.sql` (`trg_lhpt_kiem_tra_goi_pt` + `sp_doi_lich_hen_pt`), `22/22` test PASS.

2. **Đặc tả Cron Job đầu năm cho `fn_dong_bo_tong_chi_tieu_nam()` (`F-06`):**
   - **Lịch chạy đề xuất:** `00:05` ngày `01/01` hàng năm theo múi giờ `Asia/Ho_Chi_Minh`, chạy bằng role `fitnesslife_migrator` (không cấp cho `fitnesslife_app`), kèm retry & ghi log đối chiếu `SELECT COUNT(*) FROM HOI_VIEN WHERE TongChiTieuNam > 0`.

2. **Chính sách mặc định khi mở chi nhánh/gói mới (`DEC-10` / `B6`):**
   - Backfill hiện tại khởi tạo `'Đang hoạt động'` cho 192 cặp hiện hữu và các chi nhánh/gói mới tạo qua `sp_hq_tao_chi_nhanh` / `sp_hq_tao_goi_dich_vu`.
   - Nếu trong tương lai chi nhánh mới mở chỉ phục vụ một số gói nhất định (ví dụ không có Spa), Backend có thể gọi `sp_cap_nhat_trang_thai_dich_vu_chi_nhanh` ngay sau khi tạo chi nhánh.

3. **Ký duyệt chính thức từ 4 thành viên (`Duỹ`, `Huy`, `Khánh`, `Hoàng`):**
   - Toàn bộ quyết định `DEC-07`, `DEC-09`, `DEC-10`, `UIDEC-01`–`UIDEC-08` đã được người dùng xác nhận trong phiên làm việc; đang chờ review độc lập (`Phase 2.4.4`) và ký duyệt chính thức từ các thành viên theo `TEAM_REVIEW_CHECKLIST.md`.
