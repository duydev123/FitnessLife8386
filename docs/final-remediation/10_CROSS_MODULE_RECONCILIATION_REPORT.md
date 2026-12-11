# 10 — CROSS-MODULE RECONCILIATION REPORT

- **Member Store / POS → Hóa đơn → Gói tập → Điểm → Hạng**: Đồng bộ qua `sp_thanh_toan_hoa_don` và `trg_hd_capnhat_diem_hang`.
- **Hủy hóa đơn (`sp_huy_hoa_don`)**: Đồng bộ `POST /api/v1/invoices/:id/cancel` → `sp_huy_hoa_don` thu hồi `TongChiTieuNam`, `DiemTichLuy`, xét lại `MaHang`, hủy `DANG_KY_GOI`, hoàn `TON_KHO` nhất quán giữa Member Portal, Front Desk, Branch Manager và HQ.
- **Chuyển kho (`sp_tao/xuat/nhan/huy_phieu_chuyen_kho`)**: Đồng bộ `TON_KHO` 2 chi nhánh và `PHIEU_CHUYEN_KHO` theo khóa thứ tự `MaSanPham ASC`.
- **HQ Catalog & MV Refresh (`sp_hq_*`)**: Cập nhật danh mục & làm mới `mv_doanh_thu_thang_chinhanh`, `mv_thong_ke_checkin_thang` qua `hq_runtime_user` (`fitnesslife_hq`).

