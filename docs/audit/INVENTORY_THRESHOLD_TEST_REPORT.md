# Báo cáo Kiểm thử Ngưỡng Cảnh báo Tồn kho (`DEC-09`)

- **Môi trường:** Docker PostgreSQL `16.16` (`fitnesslife_p243_fresh` & `fitnesslife_p24_upgrade`).
- **Tập lệnh kiểm thử:** `test_phase243_rules.py` (kết nối thực tế bằng `fitnesslife_app`, `fitnesslife_auth`, `fitnesslife_hq`).

| STT | Kịch bản kiểm thử | Kết quả | Bằng chứng / SQLSTATE |
|---|---|---|---|
| 1 | Dữ liệu tồn kho hiện hữu được giữ nguyên sau migration | **PASS** | `SoLuongTon = 15`, `NguongCanhBao = 10` |
| 2 | Cập nhật ngưỡng `= 0` | **PASS** | `sp_cap_nhat_nguong_canh_bao_ton_kho('CN01','SP01',0)` |
| 3 | Cập nhật ngưỡng `> 0` | **PASS** | Cập nhật thành `15` |
| 4 | Từ chối ngưỡng âm (`-1`) | **PASS** | SQLSTATE `22023` |
| 5 | Từ chối ngưỡng `NULL` | **PASS** | SQLSTATE `22004` |
| 6 | `SoLuongTon = 0` -> `'Hết hàng'` | **PASS** | `v_ton_kho_chi_nhanh` trả `(0, 20, 'Hết hàng')` |
| 7 | `0 < SoLuongTon < NguongCanhBao` (`15 < 20`) -> `'Sắp hết hàng'` | **PASS** | `v_ton_kho_chi_nhanh` trả `'Sắp hết hàng'` |
| 8 | `SoLuongTon = NguongCanhBao` (`15 = 15`) -> `'Sắp hết hàng'` | **PASS** | `v_ton_kho_chi_nhanh` trả `'Sắp hết hàng'` |
| 9 | `SoLuongTon > NguongCanhBao` (`15 > 10`) -> `'Bình thường'` | **PASS** | `v_ton_kho_chi_nhanh` trả `'Bình thường'` |
| 10–12 | 2 chi nhánh có ngưỡng độc lập; sửa `CN01` không đổi `CN02` hay `SoLuongTon` | **PASS** | `CN02 = (10, 20)`, `CN01 SoLuongTon = 15` |
| 13–14 | `sp_thanh_toan_hoa_don` & `sp_huy_hoa_don` bảo toàn `NguongCanhBao` | **PASS** | `NguongCanhBao = 20` trước và sau thanh toán/hủy |
| 15–16 | `sp_xuat_phieu_chuyen_kho` & `sp_nhan_phieu_chuyen_kho` bảo toàn ngưỡng | **PASS** | `CN01 = 20`, `CN02 = 10` |
| 17 | Đồng thời `sp_thanh_toan_hoa_don` và `sp_cap_nhat_nguong_canh_bao_ton_kho` | **PASS** | `SoLuongTon = 8`, `NguongCanhBao = 12` (không mất dữ liệu) |
| 18 | Role không được phép (`fitnesslife_auth`) bị từ chối | **PASS** | SQLSTATE `42501` |
| 19 | Chạy lại `step10_final_business_rules.sql` giữ nguyên ngưỡng đã cấu hình (`25`) | **PASS** | `preserved_th_25 = 1` trên `fitnesslife_p24_upgrade` |

