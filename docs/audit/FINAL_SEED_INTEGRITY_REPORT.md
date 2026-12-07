# Báo cáo Toàn vẹn Dữ liệu Seed Cuối cùng (`FINAL_SEED_INTEGRITY_REPORT.md`)

- **Database kiểm tra:** `fitnesslife_p24_upgrade` (nâng cấp từ dataset 779k+ dòng `fitnesslife_fix_utc`, xác minh dưới cả `Etc/UTC` và `Asia/Ho_Chi_Minh`).
- **Kết quả đo đạc trực tiếp từ PostgreSQL:**
  - `HOI_VIEN`: `75,000`
  - `HOA_DON`: `80,000`
  - `CHECK_IN`: `350,000` (`DISTINCT MaCheckIn = 350,000`)
  - `CHECK_IN_ACTIVE`: `826` (khớp 100% với `CHECK_IN WHERE ThoiGianRa IS NULL = 826`)
  - `DICH_VU_CHI_NHANH`: `192` (`12` chi nhánh x `16` gói dịch vụ, 0 trùng lặp)
  - `TON_KHO < 0`: `0`
  - `HOA_DON.HinhThucThanhToan` ngoài `('Tiền mặt', 'VNPay', 'Thẻ')`: `0`
  - `DANG_KY_GOI.SoBuoiConLai < 0`: `0`
  - `v_ton_kho_chi_nhanh`: `NguongCanhBao` bảo toàn `100%` (và giữ nguyên `25` khi chạy lại `step10`).
- **Lưu ý (`F-01`):** Dataset gốc `fitnesslife_fix_utc` được sinh trước khi áp dụng lại `step3_vd02_vd05.sql` (`LICH_HEN_PT.MaDangKy`), cần áp dụng đầy đủ `step3_*` theo `DATABASE_INSTALLATION_ORDER.md` trước khi dùng `fitnesslife_p24_upgrade` cho benchmark Phase 2.5.

