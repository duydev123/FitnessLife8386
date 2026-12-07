# Báo cáo Kiểm thử Tạm ngừng Dịch vụ Chi nhánh (`DEC-10`)

- **Môi trường:** Docker PostgreSQL `16.16` (`fitnesslife_p243_fresh` & `fitnesslife_p24_upgrade`).
- **Kết quả:** **20/20 kịch bản PASS** (bao gồm 2 bài test tranh chấp đồng thời thật bằng `ThreadPoolExecutor`).

| Nhóm kịch bản | Chi tiết xác minh | Kết quả | SQLSTATE / Ghi chú |
|---|---|---|---|
| `DEC10_01` | Dịch vụ `'Đang hoạt động'` cho phép mua mới và đặt lịch PT | **PASS** | `HD_S1` thanh toán & `LH_EX1` đặt thành công |
| `DEC10_02a/b` | Dịch vụ `'Tạm ngừng'` chặn thêm `CHI_TIET_DICH_VU` mới và chặn `sp_thanh_toan_hoa_don` cho hóa đơn chờ lập trước đó (`HD_PEND`) | **PASS** | SQLSTATE `P0001` |
| `DEC10_03` | Dịch vụ `'Tạm ngừng'` chặn `sp_dat_lich_hen_pt` tại `CN01` | **PASS** | SQLSTATE `P0001` (không trừ `SoBuoiConLai`) |
| `DEC10_04` | Chi nhánh khác (`CN02`) đang `'Đang hoạt động'` vẫn đặt PT bình thường | **PASS** | `LH_CN02` thành công |
| `DEC10_05`–`10` | Gói `DKG_S1` (`Đang hiệu lực`, `SoBuoiConLai = 10`, `NgayKetThuc`), `HD_S1` (`Đã thanh toán`), `LH_EX1` (`Đã đặt`) được bảo toàn 100%, không tự hoàn tiền | **PASS** | Không thay đổi trạng thái hay số dư |
| `DEC10_11` | Kích hoạt lại `'Đang hoạt động'` khôi phục thanh toán & đặt lịch PT | **PASS** | `HD_PEND` & `LH_REACT` thành công |
| `DEC10_13`–`16` | Chặn `fitnesslife_auth` (`42501`), chặn trùng PK (`23505`), `sp_hq_tao_chi_nhanh`/`sp_hq_tao_goi_dich_vu` tự tạo liên kết `DICH_VU_CHI_NHANH` | **PASS** | `1` bản ghi `(CN88, GOI_88)` |
| `DEC10_17` | Chạy lại `step9` + `step10` trên `fitnesslife_p24_upgrade` bảo toàn trạng thái `'Tạm ngừng'` | **PASS** | `preserved_suspended = 1` |
| `DEC10_18` | Đồng thời tạm ngừng dịch vụ vs thanh toán hóa đơn (`HD_RACE`) | **PASS** | Nhất quán tuyệt đối, 0 deadlock |
| `DEC10_19` | Đồng thời kích hoạt lại vs đặt lịch PT (`LH_RACE`) | **PASS** | Nhất quán tuyệt đối, 0 deadlock |

