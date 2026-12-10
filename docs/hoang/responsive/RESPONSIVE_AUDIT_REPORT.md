# Responsive UI Audit Report — Hoang Scope (FitnessLife8386)

## 1. Phạm vi kiểm tra

- **6 màn hình thuộc phạm vi Hoàng:**
  1. Authentication: `LoginPage` (`/login`)
  2. Kiosk: `KioskCheckinPage` (`/kiosk`) + `KioskLayout`
  3. Member Portal: `MemberOverviewPage` (`/member`)
  4. Member Portal: `MemberStorePage` (`/member/plans`)
  5. Member Portal: `MemberPtBookingPage` (`/member/pt-booking`)
  6. Member Portal: `MemberHistoryReviewsPage` (`/member/history`)
- **Shared Layout & UI Primitives liên quan:** `DashboardLayout`, `Header`, `Sidebar`, `Breadcrumb`, `Pagination`, `index.css`.
- **Không chỉnh sửa:** Front Desk, Trainer, Branch Manager, Headquarters, Backend APIs, Database schema/seed.

## 2. Các lỗi phát hiện trước khi sửa (Audit Findings)

| Mã | Vị trí | Mô tả lỗi | Nguyên nhân | Mức độ |
|---|---|---|---|---|
| RESP-01 | `Header.tsx` | Không có nút mở menu điều hướng trên mobile/tablet (`<= 1023px`) | `Header` nhận prop `onOpenMobileMenu` nhưng không render nút `<Menu />` với class `.fl-mobile-menu-trigger` | **CRITICAL** |
| RESP-02 | `Sidebar.tsx` | Drawer mobile không hỗ trợ phím `Escape`, không trả focus về trigger, thiếu `overflowY: auto` | Thiếu `useEffect` lắng nghe `Escape` và `previousFocusRef`; chiều cao `minHeight: 100vh` không cuộn khi màn hình thấp (`320x568`) | **HIGH** |
| RESP-03 | `KioskLayout.tsx` & `KioskCheckinPage.tsx` | Header Kiosk cố định `height: 80px`, `padding: 0 32px`, không `flex-wrap`; QR container `200px` + padding lớn chật trên `320px–360px` | Inline styles cố định không dùng responsive classes | **HIGH** |
| RESP-04 | `Breadcrumb.tsx` | Tràn ngang `+13px` (`scrollWidth: 333 > 320`) trên `/member/history` tại `320x568` | Breadcrumb thiếu `minWidth: 0; overflow: hidden` và hiển thị đầy đủ phân đoạn cha trên màn hình rất nhỏ | **HIGH** |
| RESP-05 | `DashboardLayout.tsx` | Padding `<main>` cố định `24px` làm hẹp vùng nội dung trên mobile `320px–390px` | Inline `padding: '24px'` thay vì `p-4 md:p-6` | **MEDIUM** |
| RESP-06 | `LoginPage.tsx` | Ảnh phòng tập `4:5` (`max-h-[540px]`) đẩy toàn bộ form đăng nhập xuống dưới màn hình đầu tiên trên mobile/tablet | Cột trái hiển thị ảnh lớn trên mọi kích thước thay vì `hidden lg:block` | **MEDIUM** |
| RESP-07 | `MemberStorePage.tsx`, `MemberPtBookingPage.tsx`, `MemberHistoryReviewsPage.tsx`, `Pagination.tsx` | Thanh tìm kiếm `min-w-[240px]`, thẻ PT `sm:grid-cols-3` chật ở `640px`, bộ lọc ngày thiếu full-width mobile, `Pagination` không `flex-wrap` trên `320px` | Thiếu responsive utility classes trên các breakpoint `sm`/`md`/`xl` | **MEDIUM** |

