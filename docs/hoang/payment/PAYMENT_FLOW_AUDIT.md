# Payment Flow Audit — Member Portal (FitnessLife8386)

## 1. Đã tồn tại trước khi triển khai

- `POST /api/v1/member-portal/store/checkout` (`createOnlineInvoice`): kiểm tra tồn kho `TON_KHO`, kiểm tra trạng thái dịch vụ chi nhánh `DICH_VU_CHI_NHANH`, lấy đơn giá từ `GOI_DICH_VU` / `SAN_PHAM`, tính chiết khấu theo `HANG_HOI_VIEN`, tạo `HOA_DON` (`KenhLap='Online'`, `MaNhanVien=NULL`, `TrangThai='Chưa thanh toán'`).
- `POST /api/v1/member-portal/store/payment-callback` (`processPaymentCallback`): kiểm tra ownership và gọi `CALL public.sp_thanh_toan_hoa_don($1, $2)` nguyên tử.

## 2. Khoảng trống đã bổ sung

1. Thiếu endpoint lấy chi tiết phiên thanh toán (`GET /store/payments/:maHoaDon`), thanh toán lại (`POST /store/payments/:maHoaDon/retry`), hủy giao dịch chờ (`POST /store/payments/:maHoaDon/cancel`) và xem chi tiết hóa đơn (`GET /history/invoices/:maHoaDon`).
2. Thiếu `idempotencyKey` chống double-click khi tạo hóa đơn checkout.
3. Thiếu chặn `NODE_ENV=production` đối với cổng thanh toán giả lập (`MOCK_PAYMENT_DISABLED`).
4. Thiếu các màn hình riêng cho Checkout (`/member/checkout`), Mock Payment Gateway (`/member/payment/:maHoaDon`), Payment Result (`/member/payment/:maHoaDon/result`) và Invoice Detail (`/member/invoices/:maHoaDon`), cũng như lưu trữ giỏ hàng liên tục giữa các bước.

