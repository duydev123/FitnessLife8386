# Báo cáo Triển khai Quy tắc Dời lịch PT (`F03_PT_RESCHEDULING_IMPLEMENTATION_REPORT.md`)

- **Nhánh:** `fix/database-integration`
- **Tệp cập nhật:** `database/step10_final_business_rules.sql`
- **Quyết định áp dụng:** `F-03` Option A (đã được người dùng phê duyệt).

## 1. Kiến trúc Thực thi `F-03`
1. **Trigger `trg_lhpt_kiem_tra_goi_pt` & Hàm `fn_kiem_tra_goi_pt_lich_hen()` (`SECURITY DEFINER SET search_path = public, pg_temp`):**
   - Lắng nghe `BEFORE INSERT OR UPDATE OF MaHoiVien, MaDangKy, TrangThai, MaChiNhanh, MaNhanVien, NgayTap, BatDau, KetThuc ON public.LICH_HEN_PT`.
   - Khóa bất biến toàn bộ thông tin lập lịch và trạng thái đối với lịch đã `'Đã hoàn thành'`.
   - Khi `NEW.TrangThai = 'Đã đặt'`, phát hiện thay đổi lập lịch (`TG_OP = 'INSERT'` hoặc thay đổi `MaChiNhanh`, `MaNhanVien`, `NgayTap`, `BatDau`, `KetThuc`, `MaDangKy`, `TrangThai`):
     - Kiểm tra `DANG_KY_GOI.TrangThai = 'Đang hiệu lực'` và `NEW.NgayTap BETWEEN NgayBatDau AND NgayKetThuc`.
     - Kiểm tra `CHI_NHANH.TrangThai = 'Đang hoạt động'` và khung giờ nằm trong `[GioMoCua, GioDongCua]`.
     - Khóa `DICH_VU_CHI_NHANH (NEW.MaChiNhanh, MaGoi) FOR SHARE` và từ chối (`SQLSTATE P0001`) nếu `'Tạm ngừng'`.
   - Nếu không đổi lập lịch hoặc chuyển sang `'Đã hoàn thành'` / `'Hủy'`, trigger bỏ qua kiểm tra tạm ngừng -> bảo toàn quyền hoàn thành và hủy lịch cũ sau khi tạm ngừng.
2. **Thủ tục chính thức `sp_doi_lich_hen_pt(p_MaLichHen, p_MaChiNhanh, p_MaNhanVien, p_NgayTap, p_BatDau, p_KetThuc)` (`SECURITY DEFINER SET search_path = public, pg_temp`):**
   - Thứ tự khóa chống deadlock: `LICH_HEN_PT (FOR UPDATE)` -> `pg_advisory_xact_lock(PT, ngày)` -> `pg_advisory_xact_lock(HV)` -> `DANG_KY_GOI (FOR UPDATE)` -> `DICH_VU_CHI_NHANH (FOR SHARE)`.
   - Chỉ cấp `EXECUTE` cho `fitnesslife_app`; thu hồi từ `PUBLIC`, `fitnesslife_auth`, `fitnesslife_hq`.

