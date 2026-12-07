# Báo cáo Kiểm thử Tranh chấp Đồng thời Cuối cùng (`FINAL_BUSINESS_CONCURRENCY_REPORT.md`)

## 1. Thứ tự Khóa Chuẩn (Deadlock-Free Lock Ordering)
1. **Thanh toán hóa đơn (`sp_thanh_toan_hoa_don`):** `HOA_DON (FOR UPDATE)` -> `DICH_VU_CHI_NHANH (FOR SHARE, MaGoi ASC)` -> `TON_KHO (FOR UPDATE, MaSanPham ASC)`.
2. **Đặt lịch PT (`sp_dat_lich_hen_pt`):** `pg_advisory_xact_lock(PT, ngày)` -> `pg_advisory_xact_lock(HV)` -> `DANG_KY_GOI (FOR UPDATE)` -> `DICH_VU_CHI_NHANH (FOR SHARE)`.
3. **Cập nhật trạng thái dịch vụ / ngưỡng kho:** Khóa đơn dòng `DICH_VU_CHI_NHANH` hoặc `TON_KHO` `FOR UPDATE`.

## 2. Kết quả Chạy Thực tế bằng Kết nối Song song (`ThreadPoolExecutor`)
- **`DEC09_17` (`sp_thanh_toan_hoa_don` vs `sp_cap_nhat_nguong_canh_bao_ton_kho`):** **PASS** — `SoLuongTon` giảm chính xác từ `10 -> 8`, `NguongCanhBao` cập nhật thành `12`, 0 deadlock.
- **`DEC10_18` (`sp_cap_nhat_trang_thai_dich_vu_chi_nhanh('Tạm ngừng')` vs `sp_thanh_toan_hoa_don`):** **PASS** — Giao dịch thanh toán chỉ thành công nếu lấy khóa trước khi tạm ngừng, hoặc bị từ chối sạch (`P0001`) nếu sau khi tạm ngừng; không có trạng thái nửa vời.
- **`DEC10_19` (`sp_cap_nhat_trang_thai_dich_vu_chi_nhanh('Đang hoạt động')` vs `sp_dat_lich_hen_pt`):** **PASS** — Nhất quán giữa số lượng dòng `LICH_HEN_PT` và trạng thái trả về, 0 deadlock.

