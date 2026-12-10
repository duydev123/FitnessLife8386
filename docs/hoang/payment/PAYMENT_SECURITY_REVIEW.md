# Payment Security Review

1. **Không tin tưởng giá từ Frontend:** `storeCheckoutSchema` chỉ nhận `maGoi` / `maSanPham` và `soLuong`; toàn bộ đơn giá và chiết khấu được truy vấn trực tiếp từ PostgreSQL trong `createOnlineInvoice`.
2. **Xác thực & Ownership:** Mọi endpoint đều qua `requireAuth` + `requireRole(ROLES.MEMBER)` và kiểm tra `HOA_DON.MaHoiVien === memberId` (trả `403` nếu truy cập hóa đơn của người khác).
3. **Không dùng GET thay đổi trạng thái:** Toàn bộ thao tác tạo đơn, callback, thử lại, hủy đều dùng `POST`.
4. **Chống double-click & replay:** `idempotencyKey` cho checkout và idempotency trên `processPaymentCallback` (trả `idempotent: true` nếu đã thanh toán).
5. **Tắt giả lập ở Production:** `assertMockPaymentEnabled()` chặn `403 MOCK_PAYMENT_DISABLED` khi `NODE_ENV === 'production'`.
6. **Không thu thập dữ liệu nhạy cảm:** Không có form nhập số thẻ thật, CVV, hay OTP ngân hàng thật.

