# 04 — Stitch Visual Consistency Report

- **Stitch Project ID**: `6787140678792170054`
- **Design System**: Cal.com Minimalist Monochrome (`#242424` primary, `#FFFFFF` background, `#FAFAFA` sidebar, `#F3F4F6` surface, `#E5E7EB` border, `Inter` + `JetBrains Mono` `.tabular-nums`, Lucide icons).

## Đối chiếu từng màn hình

| Stitch Screen | Actual Route | Reference Screenshot | Actual Screenshot | Visual Differences | Severity |
|---|---|---|---|---|---|
| `Đăng nhập — FitnessLife` | `/login` | `Login.html` | `screenshots/auth/login_desktop.png` | Split-screen, tabs Đăng nhập/Đăng ký, Google OAuth, ảnh phòng tập khớp Stitch; có thêm Dev Preview cho môi trường dev | INFO |
| `Kiosk Check-in — FitnessLife` | `/kiosk` | `KioskCheckin.html` | `screenshots/kiosk/kiosk_idle_desktop.png` | Header độc lập, 2 cột QR + nhập mã khớp Stitch; giờ mở cửa ở `KioskLayout.tsx:76` còn hardcode `05:30 – 22:30` | LOW |
| `Tổng quan hội viên — FitnessLife` | `/member` | `MemberDashboard.html` | `screenshots/member-overview/overview_desktop.png` | 3 KPI cards, Gói tập, Lịch hẹn PT sắp tới, Lịch sử check-in khớp Stitch; lời chào `"Chào buổi sáng"` cố định | INFO |
| `Cửa hàng — FitnessLife` | `/member/plans` | `MemberStore.html` | `screenshots/store/store_cart_desktop.png` | Tabs Gói dịch vụ / Sản phẩm, filter chi nhánh, Cart Drawer khớp Stitch | PASS |
| `Cổng thanh toán giả lập` | `/member/payment/:id` | `MemberPaymentGateway.html` | `screenshots/payment/payment_gateway_desktop.png` | Header độc lập `FitnessLife Payment` + `TEST MODE`, bố cục 7/5, 4 nút mô phỏng khớp Stitch | PASS |
| `Thanh toán thành công` | `/member/payment/:id/result` | `MemberPaymentSuccess.html` | `screenshots/payment/payment_result_paid_desktop.png` | Header check xanh, 2 cột Thông tin giao dịch + Bước tiếp theo khớp Stitch | PASS |
| `Hóa đơn của tôi` | `/member/invoices` | `MemberInvoices.html` | `screenshots/invoices/invoices_list_desktop.png` | 3 KPI cards, 5 bộ lọc, bảng Desktop & card Mobile khớp Stitch | PASS |
| `Chi tiết đơn hàng` | `/member/invoices/:id` | `MemberOrderDetail.html` | `screenshots/invoices/invoice_detail_desktop.png` | Đã bỏ CTA trùng lặp ở header; bố cục 8/4 khớp Stitch | PASS |
| `Đặt lịch PT — FitnessLife` | `/member/pt-booking` | `MemberPTBooking.html` | `screenshots/pt-booking/pt_booking_desktop.png` | 4 bước chọn chi nhánh, HLV (không lộ mã NV), lịch, xác nhận khớp Stitch | PASS |
| `Lịch sử & đánh giá` | `/member/history` | `MemberHistory.html` | `screenshots/history/history_reviews_desktop.png` | 4 tabs và bảng dữ liệu khớp Stitch | PASS |

## Các điểm lệch ngôn ngữ / UI nhỏ
- `client/src/pages/errors/ErrorPages.tsx:7-9, 19-21`: Trang `403 — Access Denied` và `404 — Page Not Found` (`Back to Login`) vẫn dùng tiếng Anh (LOW).
- `client/src/pages/kiosk/KioskLayout.tsx:76`: Giờ mở cửa hiển thị tĩnh `05:30 – 22:30` (LOW).

