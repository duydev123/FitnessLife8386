# FitnessLife8386 — Screen Interaction Matrix

Consolidated interactive controls (tabs, drawers, modals, views, and multi-state flows) inspected across all 20 Stitch HTML files.

| Role | Screen | Tabs / Views | Modals | Drawers | Key Interactive Flows |
|---|---|---|---|---|---|
| `auth` | `login` | 6 inline auth states | — | — | Login, Register, OTP Verify, Forgot Password, Reset Password, Complete Profile, Google OAuth |
| `kiosk` | `kiosk-checkin` | 3 kiosk states | — | — | Waiting (`Đang chờ nhận diện hội viên`), Found (`Xác nhận Check-in`), Not Found (`Tra cứu mã khác`) |
| `member` | `member-overview` | `Tổng quan`, `Hồ sơ cá nhân` | — | — | Inline/form profile edit (`Họ và tên`, `Ngày sinh`, `Số điện thoại`) |
| `member` | `member-store` | `Gói dịch vụ`, `Sản phẩm` | Checkout modal (`VNPay QR`, `Thẻ ATM / Thẻ quốc tế`) | Cart drawer | Category filter (`Tất cả`, `Gym`, `Yoga`, `PT`, `Spa`), sort/search, out-of-stock (`Hết hàng`) guard |
| `member` | `member-pt-booking` | `Đặt lịch mới`, `Lịch hẹn của tôi` | Appointment detail modal | — | 4-step PT booking wizard, booking table filtering/cancellation |
| `member` | `member-history-reviews` | `Lịch sử check-in`, `Lịch sử tập PT`, `Đánh giá` | Review modal | — | Tab switching across histories, submitting star rating & feedback |
| `frontdesk` | `frontdesk-members` | — | `Đăng ký hội viên mới`, Edit member modal | `Hồ sơ hội viên` (`Thông tin cá nhân`, `Gói tập`, `Lịch sử hoạt động`) | Tier/package/month filters, member registration & profile inspection |
| `frontdesk` | `frontdesk-pos` | `Gói dịch vụ`, `Sản phẩm` | `+ Đăng ký nhanh`, `Xác nhận thanh toán tại quầy`, `Hóa đơn thanh toán` | — | Cart item selection, payment method (`Tiền mặt`, `Thẻ`, `VNPay`), receipt preview |
| `frontdesk` | `frontdesk-pt-appointments` | `Ngày`, `Tuần`, `Danh sách` | `Đặt lịch hẹn PT mới`, Cancel modal | Appointment detail drawer | Calendar/list view switching, booking & cancellation |
| `trainer` | `trainer-shifts` | `Lịch tuần`, `Danh sách ca làm việc` | `Thêm ca làm việc`, Delete confirm modal | — | Weekly/list view switching, shift registration & deletion |
| `trainer` | `trainer-schedule` | `Lịch tuần`, `Danh sách lịch hẹn` | Complete session modal, Cancel modal | Appointment detail drawer | Weekly/list view switching, session completion/cancellation |
| `trainer` | `trainer-reviews-stats` | — | — | — | Weekly chart inspection, star breakdown, feedback list |
| `branch-manager` | `branch-overview` | — | — | — | Daily revenue chart, hourly occupancy chart, today's check-in table |
| `branch-manager` | `branch-invoices` | — | `cancel-invoice-modal` (`Lý do hủy hóa đơn *`) | `invoice-detail-drawer` | Filters (`Trạng thái`, `Kênh lập`, `Phương thức thanh toán`), invoice cancellation |
| `branch-manager` | `branch-inventory` | `Tồn kho`, `Phiếu chuyển kho` | Confirm modal | `product-detail-drawer`, `create-transfer-drawer`, `transfer-detail-drawer` | Stock inspection, inter-branch transfer creation & approval/completion |
| `branch-manager` | `branch-operations-care` | `Chăm sóc hội viên`, `Trạng thái dịch vụ`, `Hiệu suất HLV` | Status toggle modal | `member-detail-drawer`, `trainer-detail-drawer` | Care follow-up, branch service status toggle, trainer performance inspection |
| `headquarters` | `hq-overview` | — | — | `branch-revenue-drawer` | 12-branch comparison chart, tier distribution, top services drill-down |
| `headquarters` | `hq-catalog` | `Chi nhánh`, `Gói dịch vụ`, `Sản phẩm`, `Hạng hội viên` | Delete confirm modal | `master-drawer` | CRUD across branches, packages, products, and membership tiers |
| `headquarters` | `hq-payroll-commission` | `Tổng hợp lương`, `Chi tiết hoa hồng PT`, `Phân bổ theo chi nhánh` | Reconciliation modal | `payroll-detail-drawer` | Payroll summary, PT commission breakdown, reconciliation confirmation |
| `headquarters` | `hq-hr-transfers` | `Danh sách nhân viên`, `Lịch sử điều chuyển` | — | `transfer-drawer`, `emp-detail-drawer` | Staff directory inspection, inter-branch staff transfer creation |

