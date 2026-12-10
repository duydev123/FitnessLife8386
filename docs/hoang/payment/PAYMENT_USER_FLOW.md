# Payment User Flow — Member Portal

```
Member Store (/member/plans)
  → Shopping Cart Drawer (memberCartStorage)
  → Checkout (/member/checkout) [VNPay | Thẻ]
  → POST /store/checkout (tạo HOA_DON 'Chưa thanh toán' + DANG_KY_GOI 'Chờ thanh toán')
  → Mock Payment Gateway (/member/payment/:maHoaDon) [TEST MODE]
      ├─ Giả lập thanh toán thành công → sp_thanh_toan_hoa_don → /result (Đã thanh toán, xóa giỏ)
      ├─ Giả lập thanh toán thất bại / timeout → giữ 'Chưa thanh toán' + giữ giỏ → /result (Thử lại)
      └─ Hủy giao dịch → sp_huy_hoa_don(..., FALSE) → /result (Đã hủy)
  → Invoice Detail (/member/invoices/:maHoaDon) & History (/member/history)
  → Member Overview (/member) [tự động cập nhật gói tập, buổi PT, điểm, chi tiêu, hạng]
```

