# 05 — Responsive & Accessibility Report

## Kiểm thử Viewport thực tế trên trình duyệt

| Viewport | Device | Screen | Kết quả | Screenshot |
|---|---|---|---|---|
| `320 × 568` | Small Mobile | `/member` | PASS — bố cục xếp dọc gọn, không cắt nút | `screenshots/responsive/overview_mobile_320x568.png` |
| `390 × 844` | Mobile | `/member` | PASS — card & bảng cuộn ngang hợp lệ | `screenshots/responsive/overview_mobile_390x844.png` |
| `390 × 844` | Mobile Drawer | `/member` (Sidebar mở) | PASS — nền trắng đặc `#FFFFFF`, backdrop làm tối nền sau, nút `Đăng xuất` truy cập được | `screenshots/responsive/mobile_sidebar_open_390x844.png` |
| `768 × 1024` | Tablet Portrait | `/member` | PASS — hiển thị gọn, không tràn khung | `screenshots/responsive/overview_tablet_768x1024.png` |
| `1024 × 768` | Tablet Landscape | `/member` | PASS — sidebar & nội dung cân đối | `screenshots/responsive/overview_tablet_1024x768.png` |
| `1440 × 900` | Desktop | Tất cả màn hình chính | PASS — không tràn ngang, spacing đồng đều | `screenshots/member-overview/overview_desktop.png` |

## Mobile Sidebar & Accessibility
- **Mobile Sidebar Drawer**: Đã kiểm tra mở bằng nút hamburger, nền đặc `#FFFFFF` (không nhìn xuyên qua), nhấn `Escape` đóng drawer và trả focus về nút `Mở menu điều hướng`.
- **Accessibility**: Có `aria-label` cho các `section`/`aside`/`select`/`radiogroup`, `role="alert"` cho thông báo lỗi, `tabular-nums` cho số liệu/mã hóa đơn.
- **Lưu ý**: `evaluate_script` trong browser subagent bị rule môi trường chặn nên `scrollWidth <= innerWidth` được xác minh trực quan qua screenshot thay vì script DOM.

