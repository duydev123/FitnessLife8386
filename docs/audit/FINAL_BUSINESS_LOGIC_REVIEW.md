# Đánh giá Logic Nghiệp vụ Độc lập (`FINAL_BUSINESS_LOGIC_REVIEW.md`)

1. **Hóa đơn, Khuyến mãi & Điểm (`REVIEW 4`):**
   - **Trên `fitnesslife_p24_huy` (đủ `step3`):** `test_step3_hoadon_hang.sql` đạt **12/12 PASS** (tổng tiền, `GiamGia`, kích hoạt `DANG_KY_GOI`, `SoBuoiConLai`, điểm `100.000 VNĐ = 1 điểm`, hạng `SILVER/GOLD/PLATINUM`, bất biến hóa đơn đã thanh toán).
   - **Điểm cần lưu ý (`F-01` & `F-06`):** Trên `fitnesslife_p24_upgrade`, thiếu `trg_hd_bao_ve_da_thanh_toan`, `trg_ctsp_bao_ve_hd`, `trg_ctdv_bao_ve_hd`, và `fn_dong_bo_tong_chi_tieu_nam` do snapshot nguồn chưa chạy lại `step3`. Ngoài ra, việc reset `TongChiTieuNam` đầu năm mới vẫn phụ thuộc cron ngoài gọi `fn_dong_bo_tong_chi_tieu_nam()` (`F-06`).
2. **PT, Lịch hẹn & Điều chuyển Nhân sự (`REVIEW 5`):**
   - `sp_dat_lich_hen_pt` (`SECURITY DEFINER`) kiểm tra đủ `HLV`, giờ chi nhánh, gói `PT 1-1` còn buổi khả dụng, `DICH_VU_CHI_NHANH`, và chống trùng lịch (`ex_lichhenpt_overbooking`).
   - `sp_hq_dieu_chuyen_nhan_vien` đóng `LICH_SU_CONG_TAC` cũ tại `v_ts - INTERVAL '1 second'`, mở bản ghi mới và cập nhật `NHAN_VIEN`, bảo toàn hoa hồng `fn_tinh_hoa_hong_pt_thang()` trước/sau điều chuyển (`CN01: 50000`, `CN99: 50000`).
   - **Phát hiện `F-01` & `F-03`:** `fitnesslife_p24_upgrade` thiếu cột `LICH_HEN_PT.MaDangKy` khiến `sp_dat_lich_hen_pt` lỗi runtime; dời lịch (`UPDATE MaChiNhanh`) chưa bị chặn khi tạm ngừng (`F-03`).
3. **Tồn kho, Ngưỡng cảnh báo & Dịch vụ Chi nhánh (`REVIEW 6`):**
   - `DEC-09` (**19/19 PASS** trên `fitnesslife_p243_fresh`): `TON_KHO.NguongCanhBao` độc lập theo `(MaChiNhanh, MaSanPham)`, `v_ton_kho_chi_nhanh` dẫn xuất chính xác 3 trạng thái, thanh toán/hủy/chuyển kho bảo toàn ngưỡng.
   - `DEC-10` (**20/20 PASS** trên `fitnesslife_p243_fresh`): Tạm ngừng dịch vụ chặn mua mới (`CHI_TIET_DICH_VU` & `sp_thanh_toan_hoa_don`) và đặt PT mới (`sp_dat_lich_hen_pt`), giữ nguyên `DANG_KY_GOI`, `LICH_HEN_PT` cũ, và `sp_checkin`.
4. **Check-in, Partition & Benchmark Readiness (`REVIEW 7 & 12`):**
   - `fitnesslife_p24_upgrade`: `350000` dòng `CHECK_IN` partition duy nhất (`DISTINCT MaCheckIn = 350000`), `CHECK_IN_ACTIVE = 826 == open_ci`, MV refresh `CONCURRENTLY` thành công, 0 chỉ mục trùng lặp.
   - **Phát hiện `F-05`:** `database/step6_benchmark/runners/run_concurrency.py:23` vẫn gọi `fn_hoang_thuc_hien_checkin` thay vì `sp_checkin` -> chưa sẵn sàng cho benchmark S0–S3 (`Verdict C = NOT READY`).

