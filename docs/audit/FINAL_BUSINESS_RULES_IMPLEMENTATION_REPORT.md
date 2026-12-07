# Báo cáo Triển khai Quy tắc Nghiệp vụ Cuối cùng (`step10_final_business_rules.sql`)

- **Nhánh:** `fix/database-integration`
- **Tệp migration:** `database/step10_final_business_rules.sql`
- **Phạm vi:** Hoàn tất `DEC-09` (ngưỡng cảnh báo tồn kho theo sản phẩm/chi nhánh) và `DEC-10` (tạm ngừng dịch vụ theo chi nhánh).

## 1. `DEC-09` — Ngưỡng Cảnh báo Tồn kho (`TON_KHO.NguongCanhBao`)
- **Mở rộng bảng `TON_KHO`:** Thêm cột `NguongCanhBao INTEGER NOT NULL DEFAULT 10` và ràng buộc `CK_TonKho_NguongCanhBao CHECK (NguongCanhBao >= 0)`.
- **Giả định migration:** Giá trị `DEFAULT 10` khớp với hằng số minh họa `LOW_STOCK_THRESHOLD = 10` trong `design/stitch/branch-manager/branch-inventory/index.html` (`L691`), giữ nguyên 100% giá trị `SoLuongTon` hiện có và không tự động reset khi chạy lại migration.
- **View dẫn xuất `v_ton_kho_chi_nhanh`:** Tính động `TrangThaiTonKho`:
  - `SoLuongTon = 0` -> `'Hết hàng'`
  - `0 < SoLuongTon <= NguongCanhBao` -> `'Sắp hết hàng'`
  - `SoLuongTon > NguongCanhBao` -> `'Bình thường'`
- **Thủ tục bảo vệ `sp_cap_nhat_nguong_canh_bao_ton_kho` (`SECURITY DEFINER SET search_path = public, pg_temp`):** Kiểm tra non-NULL (`22004`), `>= 0` (`22023`), tồn tại `CHI_NHANH`/`SAN_PHAM`/`TON_KHO`, chỉ cập nhật `NguongCanhBao`. Cấp `EXECUTE` cho `fitnesslife_app` và `fitnesslife_hq`; thu hồi từ `PUBLIC` và `fitnesslife_auth`.
- **Phân tách bảo mật:** PostgreSQL kiểm soát kiểu/giá trị hợp lệ và chặn `fitnesslife_auth`/`PUBLIC`; việc giới hạn Quản lý chi nhánh chỉ sửa ngưỡng của đúng `MaChiNhanh` mình quản lý thực thi ở tầng Express RBAC (`requireBranchScope`) vì kết nối dùng chung role `fitnesslife_app`.

## 2. `DEC-10` — Tạm ngừng Dịch vụ Theo Chi nhánh
- **Chặn mua mới ở 2 điểm:**
  1. Trigger `trg_ctdv_kiem_tra_dich_vu_cn` (`fn_ctdv_kiem_tra_dich_vu_chi_nhanh()`): Chặn thêm/sửa `CHI_TIET_DICH_VU` khi hóa đơn đang `'Chưa thanh toán'` và `DICH_VU_CHI_NHANH.TrangThai = 'Tạm ngừng'`.
  2. Thủ tục `sp_thanh_toan_hoa_don` (cập nhật `CREATE OR REPLACE PROCEDURE`, giữ nguyên thứ tự khóa `HOA_DON` -> `DICH_VU_CHI_NHANH FOR SHARE (MaGoi ASC)` -> `TON_KHO FOR UPDATE (MaSanPham ASC)`): Từ chối thanh toán hóa đơn chờ nếu dịch vụ đã bị tạm ngừng trước khi thanh toán; không làm hỏng hóa đơn đã thanh toán trước đó và không tự động hoàn tiền.
- **Chặn đặt lịch PT mới:** Cập nhật `sp_dat_lich_hen_pt` (`SECURITY DEFINER SET search_path = public, pg_temp`) và `fn_kiem_tra_goi_pt_lich_hen()` để khóa `DICH_VU_CHI_NHANH FOR SHARE` và từ chối `INSERT` lịch hẹn `'Đã đặt'` mới tại chi nhánh đang `'Tạm ngừng'` (không trừ buổi gói PT khi bị từ chối).
- **Bảo toàn quyền lợi hiện hữu:** Không sửa `DANG_KY_GOI`, không hủy `LICH_HEN_PT` đã đặt trước đó, không chặn `sp_checkin`/`sp_checkout` (giữ nguyên all-access `DEC-04`), và giữ nguyên tính hoa hồng `fn_tinh_hoa_hong_pt_thang()`.

