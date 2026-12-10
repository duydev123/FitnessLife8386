# Payment API Contract — Member Portal (`/api/v1/member-portal`)

Tất cả endpoint yêu cầu `Authorization: Bearer <JWT>` với vai trò `member`.

| Method | Endpoint | Chức năng |
|---|---|---|
| `POST` | `/store/checkout` | Tạo `HOA_DON` (`Chưa thanh toán`), hỗ trợ `idempotencyKey`, chỉ nhận `paymentMethod` in `['VNPay', 'Thẻ']`. Backend tự lấy giá từ PostgreSQL. |
| `GET` | `/store/payments/:maHoaDon` | Lấy thông tin phiên thanh toán & hóa đơn (kiểm tra ownership `MaHoiVien`). |
| `POST` | `/store/payment-callback` | Xử lý kết quả `PAID` / `FAILED` / `CANCELLED` / `TIMEOUT`. Gọi `sp_thanh_toan_hoa_don` khi `PAID`, `sp_huy_hoa_don` khi `CANCELLED`. Vô hiệu hóa ở `production`. |
| `POST` | `/store/payments/:maHoaDon/retry` | Kiểm tra lại tồn kho & trạng thái dịch vụ chi nhánh trước khi cho phép thanh toán lại cùng `maHoaDon`. |
| `POST` | `/store/payments/:maHoaDon/cancel` | Hủy hóa đơn `Chưa thanh toán` qua `sp_huy_hoa_don(..., FALSE)`. |
| `GET` | `/history/invoices/:maHoaDon` | Xem chi tiết hóa đơn (`CHI_TIET_DICH_VU`, `CHI_TIET_SAN_PHAM`, `DANG_KY_GOI`), kiểm tra ownership. |

