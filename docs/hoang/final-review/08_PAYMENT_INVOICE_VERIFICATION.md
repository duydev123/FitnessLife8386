# 08 — Payment & Invoice Verification Report

## Kiểm chứng luồng Thanh toán & Hóa đơn
- **Server-side Price Calculation**: `createOnlineInvoice` (`member-portal.repository.ts:376-434`) luôn đọc `DonGiaNiemYet` từ `GOI_DICH_VU`/`SAN_PHAM` và `TyLeChietKhau` từ `HANG_HOI_VIEN` trong PostgreSQL; frontend không thể sửa giá.
- **Stored Procedures**: Thanh toán gọi `CALL public.sp_thanh_toan_hoa_don(...)`; hủy đơn gọi `CALL public.sp_huy_hoa_don(...)`.
- **Production Guard**: `assertMockPaymentEnabled()` chặn `paymentCallback`, `retryPayment`, `cancelPendingPayment` khi `NODE_ENV === 'production'`. *(Lưu ý: `createOnlineInvoice` tại dòng 509 vẫn hardcode trả về `paymentMode: 'SIMULATED_SANDBOX'`, và `handlePaymentCallback` tại `member-portal.service.ts:122` cần bắt buộc có `body.signature` khi `VNPAY_WEBHOOK_SECRET` được cấu hình — Finding `F-REV-01` HIGH).*
- **Timezone & Ngày lập vs Ngày bắt đầu**:
  - Đã kiểm chứng trên `/member/invoices/HD_HA5P2P6CA5`: `Ngày mua: 10/12/2026 08:13`, `Ngày bắt đầu: 10/12/2026`, `Ngày hết hạn: 24/01/2027` — đã khớp sau khi sửa `isoDate()` trong `member-portal.repository.ts`.
  - **Quan sát còn tồn tại (`F-REV-08`)**: Trên `/member/payment/HD_HBX50O3B6D` vừa mới tạo, banner cảnh báo `"Đơn hàng này đã quá 15 phút kể từ lúc lập"` xuất hiện ngay lập tức do lệch timezone giữa `HOA_DON.NgayLap` (`TIMESTAMP` không timezone) và `Date.now()` khi tính `isExpired` (`member-portal.repository.ts:633-635`).

