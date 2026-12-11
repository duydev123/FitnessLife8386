# 04 — DATABASE INTEGRITY REPORT

Kiểm tra toàn vẹn dữ liệu trên `fitnesslife_dev` (chỉ đọc) và cấu trúc phân vùng/ràng buộc trên `fitnesslife_final_audit`:

## 1. Kiểm tra toàn vẹn `fitnesslife_dev`
| Kiểm tra | Kết quả | Trạng thái |
|---|---:|---|
| Hóa đơn có `TongTien < 0 OR GiamGia < 0 OR ThanhTien < 0 OR ThanhTien > TongTien` | `0` | **PASS** |
| Đăng ký gói có `SoBuoiConLai < 0` | `0` | **PASS** |
| Tồn kho âm (`TON_KHO.SoLuongTon < 0`) | `0` | **PASS** |
| `CHI_TIET_DICH_VU` orphan (không có `HOA_DON`) | `0` | **PASS** |
| `CHI_TIET_SAN_PHAM` orphan (không có `HOA_DON`) | `0` | **PASS** |
| `CHECK_IN_ACTIVE` sai lệch với `CHECK_IN` (`ThoiGianRa IS NOT NULL` hoặc orphan) | `0` | **PASS** |
| Trùng lặp `MaCheckIn` trong `CHECK_IN_GLOBAL_ID` | `0` | **PASS** |

## 2. Kiểm tra Ranking Boundaries trên `fitnesslife_final_audit` (`fn_xet_hang_hoivien`)
- `0` → `UNRANKED` (`NULL`)
- `4,999,999` → `UNRANKED` (`NULL`)
- `5,000,000` → `SILVER`
- `5,000,001` → `SILVER`
- `14,999,999` → `SILVER`
- `15,000,000` → `GOLD`
- `15,000,001` → `GOLD`
- `29,999,999` → `GOLD`
- `30,000,000` → `PLATINUM`
- `30,000,001` → `PLATINUM`

## 3. Partition Bounds (`CHECK_IN`)
Xác nhận `CHECK_IN` được phân vùng theo tháng (`check_in_2024_12` đến `check_in_2026_02`+), đi kèm bảng `CHECK_IN_ACTIVE` và `CHECK_IN_GLOBAL_ID`.

