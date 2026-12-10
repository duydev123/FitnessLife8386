# Payment UI & Responsive Review

## 1. Đồng bộ Design System

Tất cả các màn hình mới (`MemberCheckoutPage`, `MemberMockPaymentPage`, `MemberPaymentResultPage`, `MemberInvoiceDetailPage`) sử dụng `cal-portal.css`, hệ thống màu monochrome Cal.com (`zinc-950`, `zinc-300`, `white`), icon `lucide-react` và giữ nguyên `DashboardLayout`, `Header`, `Sidebar`.

## 2. Minh chứng ảnh chụp (`docs/hoang/payment/screenshots/`)

- `shopping-cart-desktop.png`, `shopping-cart-mobile.png`
- `checkout-desktop.png`, `checkout-mobile.png`
- `mock-payment-desktop.png`, `mock-payment-mobile.png`
- `payment-failed-desktop.png`, `payment-failed-mobile.png`
- `payment-success-desktop.png`, `payment-success-mobile.png`
- `invoice-detail-desktop.png`, `invoice-detail-mobile.png`
- `updated-member-overview-desktop.png`

## 3. Lỗi responsive đã phát hiện & xử lý

- Đã thêm `min-w-0` cho CSS Grid children và `break-all` cho tiêu đề mã hóa đơn trong `MemberInvoiceDetailPage.tsx` để loại bỏ tràn ngang tại `320x568`.

