# 13 — Cross-Module Regression Report

Kiểm tra smoke test trực tiếp trên trình duyệt cho 4 vai trò của các thành viên khác (`http://localhost:5173`, `fitnesslife_dev`):

| Vai trò | Tài khoản test | Route đích | Kết quả | Ghi nhận |
|---|---|---|---|---|
| Lễ tân / NVBH | `frontdesk@example.com` | `/front-desk` | PASS | Sidebar, Header (`Phạm Thu Hà`, `CN01`), bảng 207 hội viên hiển thị bình thường, 0 crash |
| Huấn luyện viên | `trainer@example.com` | `/trainer` | PASS | Sidebar, Header (`Trần Đức Huy`, `CN01`), lịch dạy tuần hiển thị bình thường, 0 crash |
| Quản lý chi nhánh | `manager@example.com` | `/branch-manager` | PASS | Sidebar, Header (`Nguyễn Thanh Bình`, `CN01`), biểu đồ & bảng check-in (thấy `HV0001 Đang tập`) hoạt động bình thường |
| Ban giám đốc | `admin@example.com` | `/hq` | PASS | Sidebar, Header (`Lê Hoàng Minh`, `CN01`), trang Scaffold HQ hiển thị bình thường |

**Kết luận**: Các thay đổi của Hoàng trên Shared Layout, Sidebar, Header, Auth và Member Portal **không gây regression** cho các module của thành viên khác.

