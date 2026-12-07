# FitnessLife8386 — Consolidated Screen Data Requirements

This document consolidates the data requirements across all 20 Stitch screens synced from project `6787140678792170054`, highlighting primary database dependencies and observed UI-to-DB gaps for Phase 2.4.2.

## 1. Per-Screen Data Summary

| Role | Screen | Primary Entities / Tables | Key Inputs, Filters & Outputs |
|---|---|---|---|
| `auth` | `login` | `HOI_VIEN` + future auth tables (DEC-07) | Login, Register, OTP Verify, Forgot/Reset Password, Google OAuth, Complete Profile (`Họ và tên`, `Email Đã xác thực`, `Số điện thoại`, `Ngày sinh`, `Số CCCD`) |
| `kiosk` | `kiosk-checkin` | `HOI_VIEN`, `CHI_NHANH`, `CHECK_IN`, `CHECK_IN_ACTIVE`, `DANG_KY_GOI` | Member lookup (QR/code), active package & branch capacity check, check-in/check-out state (`Đang chờ`, `Xác nhận Check-in`, `Không tìm thấy hội viên`) |
| `member` | `member-overview` | `HOI_VIEN`, `HANG_HOI_VIEN`, `DANG_KY_GOI`, `LICH_HEN_PT`, `CHECK_IN` | Profile edit (`Họ và tên`, `Ngày sinh`, `Số điện thoại`), tier/points summary, active packages, upcoming sessions |
| `member` | `member-store` | `GOI_DICH_VU`, `SAN_PHAM`, `TON_KHO`, `HOA_DON`, `CHI_TIET_HOA_DON` | Tabs (`Gói dịch vụ`, `Sản phẩm`), category filters (`Tất cả`, `Gym`, `Yoga`, `PT`, `Spa`), sort/search, stock badge (`Hết hàng`), cart & online checkout (`VNPay QR`, `Thẻ ATM / Thẻ quốc tế`) |
| `member` | `member-pt-booking` | `LICH_HEN_PT`, `DANG_KY_GOI`, `NHAN_VIEN`, `CA_LAM_VIEC`, `CHI_NHANH` | 4-step booking wizard (`Đặt lịch mới`), `Lịch hẹn của tôi` table & detail/cancel modal |
| `member` | `member-history-reviews` | `CHECK_IN`, `LICH_HEN_PT`, `DANH_GIA`, `NHAN_VIEN`, `CHI_NHANH` | Tabs (`Lịch sử check-in`, `Lịch sử tập PT`, `Đánh giá`), review submission modal |
| `frontdesk` | `frontdesk-members` | `HOI_VIEN`, `HANG_HOI_VIEN`, `DANG_KY_GOI`, `CHECK_IN`, `HOA_DON` | Member table, tier/package/month filters, `Đăng ký hội viên mới` modal, `Hồ sơ hội viên` drawer (`Thông tin cá nhân`, `Gói tập`, `Lịch sử hoạt động`), edit modal |
| `frontdesk` | `frontdesk-pos` | `HOI_VIEN`, `GOI_DICH_VU`, `SAN_PHAM`, `TON_KHO`, `HOA_DON`, `CHI_TIET_HOA_DON` | `Gói dịch vụ` / `Sản phẩm` tabs, `+ Đăng ký nhanh` modal, POS checkout (`Tiền mặt`, `Thẻ`, `VNPay`), receipt modal |
| `frontdesk` | `frontdesk-pt-appointments` | `LICH_HEN_PT`, `HOI_VIEN`, `NHAN_VIEN`, `DANG_KY_GOI`, `CA_LAM_VIEC` | Views (`Ngày`, `Tuần`, `Danh sách`), `Đặt lịch hẹn PT mới` modal, detail drawer, cancel modal |
| `trainer` | `trainer-shifts` | `CA_LAM_VIEC`, `NHAN_VIEN`, `CHI_NHANH` | Views (`Lịch tuần`, `Danh sách ca làm việc`), `Thêm ca làm việc` modal, delete confirm modal |
| `trainer` | `trainer-schedule` | `LICH_HEN_PT`, `HOI_VIEN`, `DANG_KY_GOI`, `CA_LAM_VIEC` | Views (`Lịch tuần`, `Danh sách lịch hẹn`), detail drawer, complete & cancel session modals |
| `trainer` | `trainer-reviews-stats` | `DANH_GIA`, `LICH_HEN_PT`, `NHAN_VIEN` | Weekly session/rating chart, star rating summary, member feedback list |
| `branch-manager` | `branch-overview` | `CHI_NHANH`, `HOA_DON`, `CHECK_IN`, `CHECK_IN_ACTIVE` | Daily revenue chart, hourly occupancy chart vs `SucChuaToiDa`, today's check-in table |
| `branch-manager` | `branch-invoices` | `HOA_DON`, `CHI_TIET_HOA_DON`, `HOI_VIEN`, `NHAN_VIEN` | Filters (`Trạng thái`, `Kênh lập`, `Phương thức thanh toán`), `invoice-detail-drawer`, `cancel-invoice-modal` (`Lý do hủy hóa đơn *`) |
| `branch-manager` | `branch-inventory` | `TON_KHO`, `SAN_PHAM`, `PHIEU_CHUYEN_KHO`, `CHI_NHANH` | Tabs (`Tồn kho`, `Phiếu chuyển kho`), `product-detail-drawer`, `create-transfer-drawer`, `transfer-detail-drawer`, confirm modal |
| `branch-manager` | `branch-operations-care` | `HOI_VIEN`, `DANG_KY_GOI`, `GOI_DICH_VU`, `NHAN_VIEN`, `LICH_HEN_PT`, `DANH_GIA` | Tabs (`Chăm sóc hội viên`, `Trạng thái dịch vụ`, `Hiệu suất HLV`), `member-detail-drawer`, `trainer-detail-drawer`, status toggle modal |
| `headquarters` | `hq-overview` | `CHI_NHANH`, `HOA_DON`, `HANG_HOI_VIEN`, `GOI_DICH_VU`, `DANG_KY_GOI` | 12-branch comparison chart, tier distribution, top services, `branch-revenue-drawer` |
| `headquarters` | `hq-catalog` | `CHI_NHANH`, `GOI_DICH_VU`, `SAN_PHAM`, `HANG_HOI_VIEN` | Tabs (`Chi nhánh` incl. `Sức chứa tối đa`, `Gói dịch vụ`, `Sản phẩm`, `Hạng hội viên` incl. `Chính sách tích điểm`), `master-drawer`, delete confirm modal |
| `headquarters` | `hq-payroll-commission` | `NHAN_VIEN`, `LICH_SU_CONG_TAC`, `LICH_HEN_PT`, `HOA_DON`, `CHI_NHANH` | Tabs (`Tổng hợp lương`, `Chi tiết hoa hồng PT`, `Phân bổ theo chi nhánh`), `payroll-detail-drawer`, reconciliation modal |
| `headquarters` | `hq-hr-transfers` | `NHAN_VIEN`, `LICH_SU_CONG_TAC`, `CHI_NHANH` | Tabs (`Danh sách nhân viên`, `Lịch sử điều chuyển`), `transfer-drawer`, `emp-detail-drawer` |

## 2. Observed UI-to-Database Mismatches (For Phase 2.4.2 Schema Review)

1. **`branch-invoices` — Payment Method Values**: Stitch filter includes `Ví MoMo` and `Chuyển khoản`, whereas `HOA_DON.HinhThucThanhToan` `CHECK` constraint only allows `('Tiền mặt', 'VNPay', 'Thẻ')`.
2. **`branch-inventory` — Stock Transfer Status Values**: Stitch filter uses `Đã duyệt` / `Hoàn tất`, whereas `PHIEU_CHUYEN_KHO.TrangThai` uses `('Chờ duyệt', 'Đang chuyển', 'Hoàn thành', 'Hủy')`.
3. **`branch-operations-care` — Branch-Level Service Toggle**: The `Trạng thái dịch vụ` tab expects toggling service availability per branch, which has no column on `GOI_DICH_VU` or a branch-service mapping table in `table.sql`.
4. **`hq-hr-transfers` — Employee Hire Date**: Displays `Ngày vào làm`, which is not a column on `NHAN_VIEN` and must be derived from `MIN(LICH_SU_CONG_TAC.NgayBatDau)` (or added if explicitly required).
5. **`hq-catalog` — Tier Points Policy**: Displays `Chính sách tích điểm` on `HANG_HOI_VIEN`, whereas `table.sql` only stores `DieuKienChiTieu` and `TyLeChietKhau`.
6. **`auth/login` — Authentication & Account Linking (DEC-07)**: Requires dedicated auth schema/tables supporting email/password, OTP verification, password reset, Google OAuth, and linking existing walk-in `HOI_VIEN` records.

