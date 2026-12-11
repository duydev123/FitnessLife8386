# 05 — BUSINESS LOGIC REGRESSION REPORT

- **Hủy hóa đơn (`F-INT-01`, `F-INT-02`)**: Đồng bộ `POST /api/v1/invoices/:id/cancel` giữa Frontend và Backend; `invoices.service.ts` ủy quyền cho `sp_huy_hoa_don($1, $2, TRUE)` thu hồi đồng bộ `TongChiTieuNam`, `DiemTichLuy`, xét lại `MaHang`, hủy `DANG_KY_GOI` và hoàn `TON_KHO`.
- **Chuyển kho (`F-INT-03`)**: `inventory.service.ts` ủy quyền hoàn toàn cho `sp_tao_phieu_chuyen_kho`, `sp_xuat_phieu_chuyen_kho`, `sp_nhan_phieu_chuyen_kho`, `sp_huy_phieu_chuyen_kho` theo lock thứ tự `MaSanPham ASC` và hỗ trợ `HEADQUARTERS`.
- **Membership Ranking (`step11`)**: Giữ nguyên quy tắc `UNRANKED` (`MaHang = NULL`, `<5M`, 0%), `SILVER` (`5M`, 5%), `GOLD` (`15M`, 10%), `PLATINUM` (`30M`, 15%) và bảo toàn hội viên cũ.
- **Subscriptions (`F-INT-18`)**: `GET /api/v1/memberships/subscriptions` hoạt động thật theo phạm vi từng vai trò.

