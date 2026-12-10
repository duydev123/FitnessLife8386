# Responsive Implementation Changelog — Hoang Scope

| File | Thay đổi đã thực hiện | Ảnh hưởng thành viên khác |
|---|---|---|
| `client/src/components/layout/Header.tsx` | Render nút hamburger `.fl-mobile-menu-trigger` gọi `onOpenMobileMenu` trên viewport `<= 1023px` | Tương thích ngược hoàn toàn; giúp tất cả vai trò mở được drawer trên mobile/tablet |
| `client/src/components/layout/Sidebar.tsx` | Thêm xử lý phím `Escape`, khôi phục focus về nút trigger khi đóng drawer, và `overflowY: 'auto'` trên `<aside>` mobile | Tương thích ngược hoàn toàn |
| `client/src/components/layout/DashboardLayout.tsx` | Đổi `<main>` padding từ `24px` cố định sang `p-4 md:p-6` | Tương thích ngược; giữ nguyên `24px` từ `768px` trở lên |
| `client/src/components/layout/Breadcrumb.tsx` | Thêm `minWidth: 0; overflow: hidden` và ẩn phân đoạn cha trên `< 640px` (`hidden sm:inline`) để tránh tràn ở `320px` | Tương thích ngược; giữ nguyên trên `>= 640px` |
| `client/src/components/ui/Pagination.tsx` | Thêm `flex-wrap gap-2` để nút phân trang không tràn trên `320px` | Tương thích ngược hoàn toàn |
| `client/src/components/layout/KioskLayout.tsx` | Responsive header (`minHeight: 72px`, `px-4 py-3 md:px-8 flex-wrap`) và `<main>` (`p-4 md:p-8`) | Chỉ dùng cho Kiosk |
| `client/src/pages/kiosk/KioskCheckinPage.tsx` | Sửa grid `minmax(min(100%, 340px), 1fr)`, padding `p-5 sm:p-8`, khung QR `w-44 h-44 sm:w-[200px] sm:h-[200px]` | Chỉ thuộc phạm vi Hoàng |
| `client/src/pages/auth/LoginPage.tsx` | Ẩn ảnh lớn bên trái trên `< 1024px` (`hidden lg:block`) để form hiển thị ngay trên màn hình mobile/tablet | Chỉ thuộc phạm vi Hoàng |
| `client/src/pages/member/MemberStorePage.tsx` | Đổi search/select toolbar sang `w-full sm:w-auto`, `sm:min-w-[240px]` | Chỉ thuộc phạm vi Hoàng |
| `client/src/pages/member/MemberPtBookingPage.tsx` | Lưới thẻ HLV dùng `grid-cols-1 sm:grid-cols-2 xl:grid-cols-3` | Chỉ thuộc phạm vi Hoàng |
| `client/src/pages/member/MemberHistoryReviewsPage.tsx` | Thanh lọc `grid-cols-1 sm:flex sm:flex-wrap` với input/select `w-full sm:w-auto` | Chỉ thuộc phạm vi Hoàng |

