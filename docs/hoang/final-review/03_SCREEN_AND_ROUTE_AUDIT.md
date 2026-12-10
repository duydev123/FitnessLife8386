# 03 — Screen & Route Completeness Audit

## Danh sách Route thuộc phạm vi Hoàng (`client/src/app/router.tsx`)

| Route | Component | Guard | Direct URL / F5 | Status |
|---|---|---|---|---|
| `/login` | `LoginPage` | Public | PASS | PASS |
| `/kiosk` | `KioskCheckinPage` | `ROLES.KIOSK` | PASS | PASS |
| `/member` | `MemberOverviewPage` | `ROLES.MEMBER` + `DashboardLayout` | PASS | PASS |
| `/member/plans` | `MemberStorePage` | `ROLES.MEMBER` + `DashboardLayout` | PASS | PASS |
| `/member/checkout` | `MemberCheckoutPage` | `ROLES.MEMBER` + `DashboardLayout` | PASS | PASS |
| `/member/payment/:maHoaDon` | `MemberMockPaymentPage` | `ROLES.MEMBER` (Header độc lập) | PASS | PASS |
| `/member/payment/:maHoaDon/result` | `MemberPaymentResultPage` | `ROLES.MEMBER` + `DashboardLayout` | PASS | PASS |
| `/member/invoices` | `MemberInvoicesPage` | `ROLES.MEMBER` + `DashboardLayout` | PASS | PASS |
| `/member/invoices/:maHoaDon` | `MemberInvoiceDetailPage` | `ROLES.MEMBER` + `DashboardLayout` | PASS | PASS |
| `/member/pt-booking` | `MemberPtBookingPage` | `ROLES.MEMBER` + `DashboardLayout` | PASS | PASS |
| `/member/history` | `MemberHistoryReviewsPage` | `ROLES.MEMBER` + `DashboardLayout` | PASS | PASS |

## Navigation Coverage Matrix

| Source Screen | Action | Destination | Expected | Actual | Status |
|---|---|---|---|---|---|
| `/login` | Đăng nhập `member@example.com` | `/member` | Tổng quan hội viên | `/member` | PASS |
| `/login` | Nhấn `Enter Kiosk Terminal` | `/kiosk` | Màn hình Kiosk | `/kiosk` | PASS |
| Sidebar Member | Nhấn `Hóa đơn` | `/member/invoices` | Danh sách hóa đơn | `/member/invoices` (28 hóa đơn) | PASS |
| `/member/plans` | Giỏ hàng → `Tiến hành thanh toán` | `/member/checkout` | Trang xác nhận thanh toán | `/member/checkout` | PASS |
| `/member/checkout` | `Xác nhận thanh toán` | `/member/payment/:maHoaDon` | Cổng thanh toán giả lập | `/member/payment/HD_HBX50O3B6D` | PASS |
| `/member/payment/:maHoaDon` | `Giả lập thanh toán thành công` | `/member/payment/:maHoaDon/result?outcome=PAID` | Kết quả thành công | `/member/payment/HD_HBX50O3B6D/result?outcome=PAID` | PASS |
| `/member/payment/:maHoaDon/result` | `Xem chi tiết đơn hàng` | `/member/invoices/:maHoaDon` | Chi tiết hóa đơn | `/member/invoices/HD_HBX50O3B6D` | PASS |
| `/member/invoices/:maHoaDon` | `Quay lại danh sách đơn hàng` | `/member/invoices` | Danh sách hóa đơn (hết 404) | `/member/invoices` | PASS |
| `/member/invoices` | Browser Back / Forward | `/member/invoices/:id` ↔ `/member/invoices` | Điều hướng lịch sử trình duyệt | Hoạt động chính xác | PASS |
| Member role | Truy cập `/branch-manager` hoặc `/kiosk` | `/unauthorized` | Chặn truy cập | `/unauthorized` | PASS |

