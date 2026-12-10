# Payment Database Verification — `fitnesslife_dev`

## 1. Stored Procedures & Triggers đã sử dụng

- `public.sp_thanh_toan_hoa_don(p_MaHoaDon, p_HinhThucThanhToan)`: Khóa dòng `HOA_DON` và `TON_KHO ... FOR UPDATE`, trừ tồn kho, chuyển `HOA_DON.TrangThai = 'Đã thanh toán'`, kích hoạt trigger cập nhật `DANG_KY_GOI` (`Đang hiệu lực`, `NgayBatDau`, `NgayKetThuc`, `SoBuoiConLai`), cập nhật `HOI_VIEN.TongChiTieuNam`, `DiemTichLuy` và nâng hạng `MaHang`.
- `public.sp_huy_hoa_don(p_MaHoaDon, p_LyDoHuy, FALSE)`: Hủy hóa đơn `Chưa thanh toán` sang `'Đã hủy'` không trừ/hoàn kho.

## 2. Trạng thái trước & sau kiểm thử thực tế trên `HV0001` (`fitnesslife_dev`)

| Chỉ số | Trước kiểm thử | Sau PAY-01..PAY-04 | Ghi nhận |
|---|---:|---:|---|
| `HOI_VIEN.TongChiTieuNam` | `17,657,500 ₫` | `24,136,500 ₫` (+ tiếp tục nâng sau E2E) | Tự động cộng dồn chính xác |
| `HOI_VIEN.DiemTichLuy` | `175` | `238` | Tự động tích điểm chính xác |
| `HOI_VIEN.MaHang` | `GOLD` | `GOLD` -> `PLATINUM` (sau đơn E2E) | Trigger tự động nâng hạng khi vượt ngưỡng 25tr |
| `TON_KHO (SP_02, CN01)` | `120` | `119` | Trừ đúng `SoLuong = 1` |
| `TON_KHO (SP_03, CN01)` | `120` | `119` | Trừ đúng `SoLuong = 1` |
| Tồn kho âm toàn bảng `TON_KHO` | `0` | `0` | Không có tồn kho âm |

